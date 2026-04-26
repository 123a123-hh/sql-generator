// ========== 搜索状态 ==========
var tableSearchQuery = '';
window._tableFieldQueries = {};

function filterTableFields(tableName) {
  var input = document.getElementById('tfq_' + tableName);
  window._tableFieldQueries[tableName] = input ? input.value : '';
  renderTableList();
  // 重新聚焦输入框，光标移到末尾
  var newInput = document.getElementById('tfq_' + tableName);
  if (newInput) {
    newInput.focus();
    var len = newInput.value.length;
    newInput.setSelectionRange(len, len);
  }
}

function hl(text, query) {
  if (!query) return text;
  var q = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var re = new RegExp('(' + q + ')', 'gi');
  return text.replace(re, '<mark class="bg-yellow-500/30 text-yellow-200 rounded px-0.5">$1</mark>');
}

function tableMatchesSearch(t, q) {
  if (!q) return true;
  var lq = q.toLowerCase();
  if (t.tableName.toLowerCase().includes(lq)) return true;
  if ((t.tableComment||'').toLowerCase().includes(lq)) return true;
  for (var i = 0; i < t.fields.length; i++) {
    var f = t.fields[i];
    if (f.name.toLowerCase().includes(lq)) return true;
    if ((f.comment||'').toLowerCase().includes(lq)) return true;
  }
  return false;
}

function fieldMatchesSearch(f, q) {
  if (!q) return false;
  var lq = q.toLowerCase();
  return f.name.toLowerCase().includes(lq) || (f.comment||'').toLowerCase().includes(lq);
}

// ========== 表列表渲染 ==========
function renderTableList() {
  const c = document.getElementById('tableList');
  const b = currentBlock();
  if (!dataDict.length) {
    c.innerHTML = '<div class="text-xs p-4 text-center leading-relaxed" style="color:var(--text-muted)">暂无数据字典<br><span style="color:var(--text-muted);opacity:.6">点击"加载示例"或"导入字典"</span></div>';
    document.getElementById('tableCount').textContent = '0';
    return;
  }
  var q = tableSearchQuery;
  var filtered = q ? dataDict.filter(function(t) { return tableMatchesSearch(t, q); }) : dataDict;
  document.getElementById('tableCount').textContent = filtered.length + (q ? '/' + dataDict.length : '');
  const sel = b ? b.selectedTables : [];
  c.innerHTML = filtered.map(function(t) {
    const isSel = sel.includes(t.tableName);
    var showFields = isSel || !!q; // expand if selected or searching
    return '<div class="table-card ' + (isSel ? 'selected' : '') + ' p-3.5 mb-2.5" onclick="toggleTableInBlock(\'' + (b ? b.id : '') + '\',\'' + t.tableName + '\')">'
      + '<div class="flex items-center justify-between">'
      + '<div class="flex-1 min-w-0">'
      + '<div class="text-sm font-semibold truncate flex items-center gap-2" style="color:var(--text-primary)">'
      + (isSel ? '<span class="w-2.5 h-2.5 rounded-full" style="background:linear-gradient(135deg,#22d3ee,#818cf8);box-shadow:0 0 8px rgba(34,211,238,.4)"></span>' : '')
      + hl(t.tableName, q)
      + '</div>'
      + '<div class="text-xs truncate mt-1" style="color:var(--text-muted)">' + hl(t.tableComment || '—', q) + '</div>'
      + '</div>'
      + '<span class="text-[10px] ml-2 whitespace-nowrap px-2 py-0.5 rounded-full" style="color:var(--text-muted);background:rgba(255,255,255,.04)">' + t.fields.length + ' 字段</span>'
      + '</div>'
      + (showFields ? (function() {
          var tfq = window._tableFieldQueries[t.tableName] || '';
          var lowerTfq = tfq.toLowerCase();
          var needFieldSearch = t.fields.length >= 5;
          var fieldSearchHtml = needFieldSearch ? '<div class="mb-2.5" onclick="event.stopPropagation()"><input id="tfq_' + t.tableName + '" type="text" placeholder="搜索字段名/类型..." value="' + tfq.replace(/"/g, '&quot;') + '" class="w-full bg-white/10 border border-white/15 rounded-xl px-2.5 py-1.5 text-[11px] text-slate-300 placeholder-slate-500 focus:outline-none focus:border-indigo-400/60 focus:bg-white/15" oninput="filterTableFields(\'' + t.tableName + '\')" onkeydown="event.stopPropagation()"></div>' : '';
          var fieldHtmls = [];
          t.fields.forEach(function(f) {
            var fk = t.tableName + '.' + f.name;
            var fSel = b.selectedFields.includes(fk);
            var fMatch = fieldMatchesSearch(f, q);
            if (q && !isSel && !fMatch) return;
            // 每表字段搜索过滤
            if (tfq && !f.name.toLowerCase().includes(lowerTfq) && !(f.comment||'').toLowerCase().includes(lowerTfq) && !f.type.toLowerCase().includes(lowerTfq)) return;
            var fName = fMatch ? hl(f.name, q) : f.name;
            var fComment = f.comment ? '<span class="text-[9px] ml-2 truncate overflow-hidden min-w-0" style="color:var(--text-muted);opacity:.7" title="' + f.comment.replace(/"/g, '&quot;') + '">' + hl(f.comment, q) + '</span>' : '';
            fieldHtmls.push('<div class="flex items-center justify-between px-2 py-0.5 text-xs rounded cursor-pointer ' + (fSel ? 'text-indigo-300 bg-white/5' : '') + ' ' + (fMatch ? ' bg-yellow-500/10' : '') + '" style="' + (fSel ? '' : 'color:var(--text-secondary)') + '" onclick="event.stopPropagation();toggleFieldInBlock(\'' + b.id + '\',\'' + t.tableName + '\',\'' + f.name + '\')">'
              + '<span class="flex-1 min-w-0 flex items-center">'
              + '<span class="font-mono truncate whitespace-nowrap shrink-0" style="color:' + (fSel ? 'var(--accent-cyan)' : 'var(--text-secondary)') + '">' + fName + '</span>'
              + fComment
              + '</span>'
              + '<span class="text-[10px] ml-1 whitespace-nowrap shrink-0" style="color:var(--text-muted);opacity:.5">' + f.type + '</span>'
              + '</div>');
          });
          var overflow = t.fields.length > 8;
          var emptyHint = tfq && fieldHtmls.length === 0 ? '<div class="text-[10px] text-slate-600 text-center py-2">无匹配字段</div>' : '';
          return '<div class="mt-2 pt-2 border-t border-white/10' + (overflow ? ' field-scroll' : '') + '"' + (overflow ? ' style="max-height:250px;overflow-y:auto;overflow-x:hidden;"' : '') + '>'
            + fieldSearchHtml
            + emptyHint
            + fieldHtmls.join('')
            + '</div>';
        })() : '')
    + '</div>';
  }).join('');
}

function filterTables() {
  tableSearchQuery = (document.getElementById('tableSearch') || {}).value || '';
  renderTableList();
}

// ========== 表/字段选择 ==========
function toggleTableInBlock(blockId, tableName) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  const idx = b.selectedTables.indexOf(tableName);
  const t = dataDict.find(x => x.tableName === tableName);
  if (idx >= 0) {
    b.selectedTables.splice(idx, 1);
    b.selectedFields = b.selectedFields.filter(f => !f.startsWith(tableName + '.'));
    b.joinRelations = b.joinRelations.filter(r => r.tableA !== tableName && r.tableB !== tableName);
    b.conditions = b.conditions.filter(c => c.table !== tableName);
    b.groupBys = b.groupBys.filter(g => g.table !== tableName);
    b.havingConditions = b.havingConditions.filter(h => h.table !== tableName);
    b.orderBys = b.orderBys.filter(o => o.table !== tableName);
  } else if (t) {
    b.selectedTables.push(tableName);
    // 默认只选择第一个字段
    if (t.fields.length > 0) {
      const fk = tableName + '.' + t.fields[0].name;
      if (!b.selectedFields.includes(fk)) b.selectedFields.push(fk);
    }
  }
  saveToLocalStorage();
  renderAll();
}

function toggleFieldInBlock(blockId, tableName, fieldName) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  const fk = tableName + '.' + fieldName;
  const idx = b.selectedFields.indexOf(fk);
  if (idx >= 0) {
    b.selectedFields.splice(idx, 1);
  } else {
    b.selectedFields.push(fk);
    if (!b.selectedTables.includes(tableName)) b.selectedTables.push(tableName);
  }
  saveToLocalStorage();
  renderAll();
}

function addStarField(blockId, tableName) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  const starKey = tableName + '.*';
  if (b.selectedFields.includes(starKey)) return;
  b.selectedFields.push(starKey);
  if (!b.selectedTables.includes(tableName)) b.selectedTables.push(tableName);
  saveToLocalStorage();
  renderAll();
}

function setAggregateInBlock(blockId, fieldKey, value) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  if (value.startsWith('→ ')) {
    // 切换聚合目标字段：把当前聚合函数迁移到新字段
    const newKey = value.substring(2);
    const curAgg = b.fieldAggregates[fieldKey];
    if (curAgg && newKey !== fieldKey) {
      delete b.fieldAggregates[fieldKey];
      b.fieldAggregates[newKey] = curAgg;
      if (!b.selectedFields.includes(newKey)) {
        b.selectedFields.push(newKey);
        const di = newKey.indexOf('.');
        const newTable = newKey.substring(0, di);
        if (!b.selectedTables.includes(newTable)) b.selectedTables.push(newTable);
      }
    }
  } else if (value === '') {
    delete b.fieldAggregates[fieldKey];
  } else {
    b.fieldAggregates[fieldKey] = value;
  }
  saveToLocalStorage();
  renderAll();
}

// ========== 聚合与别名 ==========
function addQuickAggregate(aggType) {
  const b = currentBlock();
  if (!b) return showToast('请先选择查询块');
  if (!b.selectedFields.length) return showToast('请先在左侧选择表和字段');
  const fk = b.selectedFields[b.selectedFields.length - 1];
  if (b.fieldAggregates[fk] === aggType) {
    delete b.fieldAggregates[fk];
  } else {
    b.fieldAggregates[fk] = aggType;
  }
  saveToLocalStorage();
  renderAll();
}

function setAliasInBlock(blockId, fieldKey) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  const cur = b.fieldAliases[fieldKey] || '';
  const val = prompt('输入字段别名（留空取消）:', cur);
  if (val === null) return;
  if (val.trim() === '') delete b.fieldAliases[fieldKey];
  else b.fieldAliases[fieldKey] = val.trim();
  saveToLocalStorage();
  renderAll();
}

// ========== JOIN ==========
function updateJoinInBlock(blockId, tableA, tableB) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  const jk = tableA + '-' + tableB;
  const elFA = document.getElementById('jba_' + blockId + '_' + jk);
  const elFB = document.getElementById('jbb_' + blockId + '_' + jk);
  const elJT = document.getElementById('jbt_' + blockId + '_' + jk);
  if (!elFA || !elFB || !elJT) return;
  const fA = elFA.value, fB = elFB.value, jT = elJT.value;
  if (fA.startsWith('选') || fB.startsWith('选')) return;
  b.joinRelations = b.joinRelations.filter(r =>
    !((r.tableA === tableA && r.tableB === tableB) || (r.tableA === tableB && r.tableB === tableA))
  );
  b.joinRelations.push({ tableA, tableB, fieldA: fA, fieldB: fB, joinType: jT || 'INNER JOIN' });
  saveToLocalStorage();
  renderAll();
}

// ========== WHERE 条件 ==========
function addConditionInBlock(blockId) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  const allFields = b.selectedTables.flatMap(tn => {
    const t = dataDict.find(x => x.tableName === tn);
    return t ? t.fields.map(f => ({ table: tn, name: f.name })) : [];
  });
  if (!allFields.length) return showToast('请先选择表');
  const f = allFields[0];
  b.conditions.push({ table: f.table, field: f.name, operator: '=', value: '', logic: 'AND' });
  saveToLocalStorage();
  renderAll();
}

function updateCondInBlock(blockId, index, prop, value) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b || !b.conditions[index]) return;
  b.conditions[index][prop] = value;
  if (prop === 'fieldKey' && value.includes('.')) {
    var p = value.split('.');
    b.conditions[index].table = p[0];
    b.conditions[index].field = p[1];
  }
  saveToLocalStorage();
  renderAll();
}

function removeCondInBlock(blockId, index) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.conditions.splice(index, 1);
  saveToLocalStorage();
  renderAll();
}

// ========== GROUP BY ==========
function addGroupByInBlock(blockId) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  const allFields = b.selectedTables.flatMap(tn => {
    const t = dataDict.find(x => x.tableName === tn);
    return t ? t.fields.map(f => ({ table: tn, name: f.name })) : [];
  });
  if (!allFields.length) return showToast('请先选择表');
  const f = allFields[0];
  b.groupBys.push({ table: f.table, field: f.name });
  saveToLocalStorage();
  renderAll();
}

function updateGBInBlock(blockId, index, prop, value) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b || !b.groupBys[index]) return;
  if (prop === 'fieldKey' && value.includes('.')) {
    var p2 = value.split('.');
    b.groupBys[index].table = p2[0];
    b.groupBys[index].field = p2[1];
  }
  saveToLocalStorage();
  renderAll();
}

function removeGBInBlock(blockId, index) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.groupBys.splice(index, 1);
  saveToLocalStorage();
  renderAll();
}

// ========== HAVING ==========
function addHavingInBlock(blockId) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  if (!b.groupBys.length) return showToast('请先添加 GROUP BY');
  b.havingConditions.push({ aggregate: 'COUNT', field: '', table: '', operator: '=', value: '0', logic: 'AND' });
  saveToLocalStorage();
  renderAll();
}

function updateHavingInBlock(blockId, index, prop, value) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b || !b.havingConditions[index]) return;
  b.havingConditions[index][prop] = value;
  if (prop === 'fieldKey' && value !== '*' && value.includes('.')) {
    var p3 = value.split('.');
    b.havingConditions[index].table = p3[0];
    b.havingConditions[index].field = p3[1];
  } else if (prop === 'fieldKey' && value === '*') {
    b.havingConditions[index].field = '';
    b.havingConditions[index].table = '';
  }
  saveToLocalStorage();
  renderAll();
}

function removeHavingInBlock(blockId, index) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.havingConditions.splice(index, 1);
  saveToLocalStorage();
  renderAll();
}

// ========== ORDER BY ==========
function addOrderByInBlock(blockId) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  const allFields = b.selectedTables.flatMap(tn => {
    const t = dataDict.find(x => x.tableName === tn);
    return t ? t.fields.map(f => ({ table: tn, name: f.name })) : [];
  });
  if (!allFields.length) return showToast('请先选择表');
  const f = allFields[0];
  b.orderBys.push({ table: f.table, field: f.name, direction: 'ASC' });
  saveToLocalStorage();
  renderAll();
}

function updateOBInBlock(blockId, index, prop, value) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b || !b.orderBys[index]) return;
  b.orderBys[index][prop] = value;
  if (prop === 'fieldKey' && value.includes('.')) {
    var p4 = value.split('.');
    b.orderBys[index].table = p4[0];
    b.orderBys[index].field = p4[1];
  }
  saveToLocalStorage();
  renderAll();
}

function removeOBInBlock(blockId, index) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.orderBys.splice(index, 1);
  saveToLocalStorage();
  renderAll();
}

// ========== 选项 ==========
function toggleBlockDistinct(blockId, checked) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.useDistinct = checked;
  saveToLocalStorage();
  renderAll();
}

function updateBlockLimit(blockId, value) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.limitCount = value.replace(/\D/g, '');
  saveToLocalStorage();
  renderAll();
}

// ========== 子查询管理 ==========
function updateBlockRefType(blockId, refType) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.subQueryRefType = refType;
  if (refType === 'FROM') b.subQueryRefField = '';
  saveToLocalStorage();
  renderAll();
}

function updateBlockAlias(blockId, alias) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.alias = alias;
  saveToLocalStorage();
  renderAll();
}

function updateBlockRefField(blockId, field) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b) return;
  b.subQueryRefField = field;
  saveToLocalStorage();
  renderAll();
}

function addSubQuery() {
  const b = currentBlock();
  if (!b) {
    const main = createBlock('');
    queryBlocks.push(main);
    currentBlockId = main.id;
    saveToLocalStorage();
    renderAll();
    return;
  }
  const sq = createBlock('');
  sq.parentBlockId = b.id;
  sq.subQueryRefType = 'IN';
  queryBlocks.push(sq);
  currentBlockId = sq.id;
  saveToLocalStorage();
  renderAll();
}

function removeSubQuery(blockId) {
  const b = queryBlocks.find(x => x.id === blockId);
  if (!b || !b.parentBlockId) return showToast('无法删除主查询');
  var recurse = function(id) {
    queryBlocks.filter(function(x) { return x.parentBlockId === id; }).forEach(function(c) { recurse(c.id); });
    queryBlocks = queryBlocks.filter(function(x) { return x.id !== id; });
  };
  recurse(blockId);
  currentBlockId = queryBlocks.find(function(x) { return !x.parentBlockId; })?.id || (queryBlocks[0]?.id || null);
  saveToLocalStorage();
  renderAll();
}

// ========== SQL 生成（递归支持嵌套子查询）==========
function indentSQL(sql, n) {
  var prefix = '';
  for (var i = 0; i < n; i++) prefix += '  ';
  return prefix + sql.replace(/\n/g, '\n' + prefix);
}

function generateBlockSQL(blockId, cache) {
  if (cache[blockId]) return cache[blockId];
  var b = queryBlocks.find(function(x) { return x.id === blockId; });
  if (!b) { cache[blockId] = ''; return ''; }

  // 先生成所有子查询
  var children = queryBlocks.filter(function(x) { return x.parentBlockId === blockId; });
  children.forEach(function(c) { generateBlockSQL(c.id, cache); });

  // 收集字段
  var selectParts = [];
  var allFields = b.selectedFields;
  if (allFields.length === 0 && !b.parentBlockId) {
    cache[blockId] = '-- 请选择字段';
    return cache[blockId];
  }

  // 找出显式 * 条目
  var explicitStars = {};
  var tablesInFields = {};
  for (var sf = 0; sf < allFields.length; sf++) {
    var fk0 = allFields[sf];
    var di = fk0.indexOf('.');
    var tn0 = fk0.substring(0, di);
    var fn0 = fk0.substring(di + 1);
    if (fn0 === '*') explicitStars[tn0] = true;
    else tablesInFields[tn0] = true;
  }

  // 判断哪些表的所有字段都被选了（无显式 * 时折叠为 table.*）
  var collapsedTables = {};
  for (var tif in tablesInFields) {
    if (explicitStars[tif]) continue;
    var dt = dataDict.find(function(x) { return x.tableName === tif; });
    if (!dt || !dt.fields.length) continue;
    var allSel = true;
    for (var fi2 = 0; fi2 < dt.fields.length; fi2++) {
      if (allFields.indexOf(tif + '.' + dt.fields[fi2].name) < 0) { allSel = false; break; }
    }
    if (allSel) collapsedTables[tif] = true;
  }

  // 生成 SELECT 子句
  var coveredTables = {};
  for (var i = 0; i < allFields.length; i++) {
    var fk = allFields[i];
    var dotIdx = fk.indexOf('.');
    var tn = fk.substring(0, dotIdx);
    var fn = fk.substring(dotIdx + 1);
    var ag = b.fieldAggregates[fk];
    var al = b.fieldAliases[fk];

    if (fn === '*') {
      // 显式 * 条目
      selectParts.push(tn + '.*');
      coveredTables[tn] = true;
    } else if (collapsedTables[tn]) {
      // 该表全字段选中且无显式 * → 折叠为 table.*
      if (!coveredTables[tn]) {
        selectParts.push(tn + '.*');
        coveredTables[tn] = true;
      }
      // 跳过后续同表字段
    } else {
      if (ag) {
        if (ag === 'COUNT') {
          selectParts.push('COUNT(' + tn + '.' + fn + ')' + (al ? ' AS ' + al : ''));
        } else {
          selectParts.push(ag + '(' + tn + '.' + fn + ')' + (al ? ' AS ' + al : ''));
        }
      } else {
        selectParts.push(tn + '.' + fn + (al ? ' AS ' + al : ''));
      }
    }
  }

  if (selectParts.length === 0) selectParts.push('*');

  var distinct = b.useDistinct ? 'DISTINCT ' : '';
  var sql = 'SELECT ' + distinct + selectParts.join(',\n       ');

  // FROM 子句
  var tables = b.selectedTables;
  var fromChildren = queryBlocks.filter(function(x) { return x.parentBlockId === blockId && x.subQueryRefType === 'FROM'; });

  if (tables.length > 0) {
    sql += '\nFROM ' + tables[0];
    if (b.joinRelations.length > 0) {
      for (var ji = 0; ji < b.joinRelations.length; ji++) {
        var jr = b.joinRelations[ji];
        sql += '\n' + (jr.joinType || 'INNER JOIN') + ' ' + jr.tableB + ' ON ' + jr.tableA + '.' + jr.fieldA + ' = ' + jr.tableB + '.' + jr.fieldB;
      }
    }
    // 尚未被 JOIN 覆盖的表
    var joined = {};
    joined[tables[0]] = true;
    for (var ji2 = 0; ji2 < b.joinRelations.length; ji2++) joined[b.joinRelations[ji2].tableB] = true;
    for (var ti = 0; ti < tables.length; ti++) {
      if (!joined[tables[ti]]) sql += '\n, ' + tables[ti];
    }
    // FROM 类型子查询作为派生表
    for (var fi = 0; fi < fromChildren.length; fi++) {
      var fc = fromChildren[fi];
      if (cache[fc.id] && cache[fc.id] !== '-- 请选择字段') {
        sql += '\nLEFT JOIN (\n' + indentSQL(cache[fc.id], 1) + '\n) AS ' + (fc.alias || fc.id) + ' ON 1=1';
      }
    }
  } else if (fromChildren.length > 0) {
    // 只有子查询作为 FROM 源
    var fc2 = fromChildren[0];
    if (cache[fc2.id] && cache[fc2.id] !== '-- 请选择字段') {
      sql += '\nFROM (\n' + indentSQL(cache[fc2.id], 1) + '\n) AS ' + (fc2.alias || fc2.id);
    }
  }

  // WHERE 子句
  var whereParts = [];
  for (var ci = 0; ci < b.conditions.length; ci++) {
    var c = b.conditions[ci];
    if (!c.table || !c.field) continue;
    var cond;
    if (c.operator === 'IS NULL' || c.operator === 'IS NOT NULL') {
      cond = c.table + '.' + c.field + ' ' + c.operator;
    } else if (c.operator === 'IN' || c.operator === 'NOT IN') {
      cond = c.table + '.' + c.field + ' ' + c.operator + ' (' + c.value + ')';
    } else if (c.operator === 'BETWEEN') {
      cond = c.table + '.' + c.field + ' BETWEEN ' + c.value;
    } else if (c.operator === 'LIKE') {
      cond = c.table + '.' + c.field + " LIKE '" + c.value + "'";
    } else {
      cond = c.table + '.' + c.field + ' ' + c.operator + " '" + c.value + "'";
    }
    whereParts.push({ logic: c.logic || 'AND', cond: cond });
  }

  // WHERE 类型子查询 (IN / NOT IN / EXISTS)
  var whereChildren = queryBlocks.filter(function(x) {
    return x.parentBlockId === blockId && ['IN', 'NOT_IN', 'EXISTS'].indexOf(x.subQueryRefType) >= 0;
  });
  for (var wi = 0; wi < whereChildren.length; wi++) {
    var wc = whereChildren[wi];
    if (cache[wc.id] && cache[wc.id] !== '-- 请选择字段') {
      var childSQL = cache[wc.id].replace(/\n/g, '\n  ');
      if (wc.subQueryRefType === 'EXISTS') {
        whereParts.push({ logic: 'AND', cond: 'EXISTS (\n  ' + childSQL + '\n)' });
      } else if (wc.subQueryRefType === 'IN' && wc.subQueryRefField) {
        whereParts.push({ logic: 'AND', cond: wc.subQueryRefField + ' IN (\n  ' + childSQL + '\n)' });
      } else if (wc.subQueryRefType === 'NOT_IN' && wc.subQueryRefField) {
        whereParts.push({ logic: 'AND', cond: wc.subQueryRefField + ' NOT IN (\n  ' + childSQL + '\n)' });
      }
    }
  }

  if (whereParts.length > 0) {
    sql += '\nWHERE ';
    for (var wpi = 0; wpi < whereParts.length; wpi++) {
      if (wpi > 0) sql += ' ' + whereParts[wpi].logic + ' ';
      sql += whereParts[wpi].cond;
    }
  }

  // GROUP BY
  if (b.groupBys.length > 0) {
    var gbFields = [];
    for (var gi = 0; gi < b.groupBys.length; gi++) {
      var g = b.groupBys[gi];
      if (g.table && g.field) gbFields.push(g.table + '.' + g.field);
    }
    if (gbFields.length > 0) sql += '\nGROUP BY ' + gbFields.join(', ');
  }

  // HAVING
  if (b.havingConditions.length > 0) {
    var hParts = [];
    for (var hi = 0; hi < b.havingConditions.length; hi++) {
      var h = b.havingConditions[hi];
      if (h.aggregate && h.operator) {
        var hfn = h.field ? (h.table + '.' + h.field) : '*';
        var hCond = h.aggregate + '(' + hfn + ') ' + h.operator + ' ' + h.value;
        hParts.push({ logic: h.logic || 'AND', cond: hCond });
      }
    }
    if (hParts.length > 0) {
      sql += '\nHAVING ';
      for (var hpi = 0; hpi < hParts.length; hpi++) {
        if (hpi > 0) sql += ' ' + hParts[hpi].logic + ' ';
        sql += hParts[hpi].cond;
      }
    }
  }

  // ORDER BY
  if (b.orderBys.length > 0) {
    var obParts = [];
    for (var oi = 0; oi < b.orderBys.length; oi++) {
      var o = b.orderBys[oi];
      if (o.table && o.field) obParts.push(o.table + '.' + o.field + ' ' + (o.direction || 'ASC'));
    }
    if (obParts.length > 0) sql += '\nORDER BY ' + obParts.join(', ');
  }

  // LIMIT
  if (b.limitCount) sql += '\nLIMIT ' + b.limitCount;

  cache[blockId] = sql;
  return sql;
}

function updateSQL() {
  var cache = {};
  var mainBlock = queryBlocks.find(function(b) { return !b.parentBlockId; });
  if (!mainBlock) {
    document.getElementById('sqlPreview').textContent = '-- 无主查询';
    document.getElementById('sqlHint').textContent = '无';
    return;
  }
  var sql = generateBlockSQL(mainBlock.id, cache);
  document.getElementById('sqlPreview').textContent = sql || '-- 请选择字段和表';
  var cb = currentBlock();
  document.getElementById('sqlHint').textContent = (cb && cb.parentBlockId) ? '子查询' : '主查询';
}

// ========== 复制 / 重置 ==========
function copySQL() {
  var sql = document.getElementById('sqlPreview').textContent;
  if (!sql || sql.startsWith('--')) return showToast('无 SQL 可复制');
  navigator.clipboard.writeText(sql).then(function() {
    showToast('✅ SQL 已复制到剪贴板');
  }, function() {
    showToast('复制失败，请手动选择复制');
  });
}

function resetAll() {
  if (!confirm('确定要清空所有配置？此操作不可恢复。')) return;
  dataDict = [];
  queryBlocks = [];
  blockIdCounter = 0;
  var b = createBlock('');
  queryBlocks.push(b);
  currentBlockId = b.id;
  localStorage.removeItem('sqlGen_dataDict');
  localStorage.removeItem('sqlGen_blocks');
  renderAll();
}

// ========== Toast 提示 ==========
function showToast(msg) {
  var existing = document.getElementById('toast');
  if (existing) existing.remove();
  var el = document.createElement('div');
  el.id = 'toast';
  el.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-5 py-2.5 rounded-xl text-sm shadow-xl z-[100] transition-all duration-300 opacity-0';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(function() { el.style.opacity = '1'; }, 10);
  setTimeout(function() {
    el.style.opacity = '0';
    setTimeout(function() { el.remove(); }, 300);
  }, 2000);
}

// ========== 导入导出 ==========
var excelParsedData = null;

function switchImportTab(tab) {
  document.getElementById('tabJson').className = tab === 'json' ? 'px-4 py-2 bg-indigo-500 text-white rounded-lg text-sm font-medium' : 'px-4 py-2 rounded-lg text-sm font-medium';
  document.getElementById('tabJson').style.cssText = tab === 'json' ? '' : 'background:rgba(255,255,255,.05);color:var(--text-secondary)';
  document.getElementById('tabExcel').className = tab === 'excel' ? 'px-4 py-2 bg-indigo-500 text-white rounded-lg text-sm font-medium' : 'px-4 py-2 rounded-lg text-sm font-medium';
  document.getElementById('tabExcel').style.cssText = tab === 'excel' ? '' : 'background:rgba(255,255,255,.05);color:var(--text-secondary)';
  document.getElementById('jsonImportPanel').style.display = tab === 'json' ? '' : 'none';
  document.getElementById('excelImportPanel').style.display = tab === 'excel' ? '' : 'none';
}

function importDataDict() {
  var raw = document.getElementById('importData').value.trim();
  if (!raw) return showToast('请粘贴 JSON 数据');
  try {
    var parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('必须是数组');
    for (var i = 0; i < parsed.length; i++) {
      var t = parsed[i];
      if (!t.tableName || !t.fields || !Array.isArray(t.fields)) throw new Error('第' + (i + 1) + '项格式错误');
    }
    dataDict = parsed;
    saveToLocalStorage();
    document.getElementById('importModal').classList.add('hidden');
    document.getElementById('importData').value = '';
    showToast('✅ 成功导入 ' + parsed.length + ' 张表');
    renderAll();
  } catch (e) {
    showToast('❌ JSON 格式错误: ' + e.message);
  }
}

function handleExcelSelect(event) {
  var file = event.target.files[0];
  if (file) parseExcelFile(file);
}

function handleExcelDrop(event) {
  event.preventDefault();
  event.target.classList.remove('border-indigo-400');
  var file = event.dataTransfer.files[0];
  if (file) parseExcelFile(file);
}

function parseExcelFile(file) {
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var wb = XLSX.read(e.target.result, { type: 'array' });
      var sheet = wb.Sheets[wb.SheetNames[0]];
      var rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      if (rows.length < 2) return showToast('Excel 至少需要标题行+数据行');
      var header = rows[0];
      // 自动检测列映射（支持新格式：表名,表描述,字段名,字段类型,字段说明）
      var map = { tableName: -1, tableComment: -1, fieldName: -1, fieldType: -1, fieldComment: -1 };
      for (var i = 0; i < header.length; i++) {
        var h = String(header[i]).toLowerCase();
        if (h.indexOf('表名') >= 0) map.tableName = i;
        if (h.indexOf('表描述') >= 0 || h.indexOf('表说明') >= 0 || h.indexOf('表备注') >= 0) map.tableComment = i;
        if (h.indexOf('字段名') >= 0 || h.indexOf('字段') >= 0 || h === 'name' || h === 'column' || h.indexOf('列') >= 0) map.fieldName = i;
        if (h.indexOf('类型') >= 0 || h === 'type') map.fieldType = i;
        if (h.indexOf('说明') >= 0 || h === 'comment' || h.indexOf('备注') >= 0 || h.indexOf('含义') >= 0) map.fieldComment = i;
      }
      if (map.fieldName < 0 || map.fieldType < 0) return showToast('未识别到字段名或类型列，请检查表头包含 字段名/类型 相关列');
      var fields = [], firstTableName = '', firstTableComment = '';
      for (var r = 1; r < rows.length; r++) {
        var row = rows[r];
        if (!row[map.fieldName]) continue;
        fields.push({
          name: String(row[map.fieldName]).trim(),
          type: String(row[map.fieldType] || '').trim(),
          comment: String(map.fieldComment >= 0 ? row[map.fieldComment] : '').trim()
        });
        if (map.tableName >= 0 && row[map.tableName] && !firstTableName) firstTableName = String(row[map.tableName]).trim();
        if (map.tableComment >= 0 && row[map.tableComment] && !firstTableComment) firstTableComment = String(row[map.tableComment]).trim();
      }
      if (!fields.length) return showToast('未解析到有效字段');
      var fileName = file.name.replace(/\.(xlsx|xls)$/i, '');
      var tableName = firstTableName || fileName;
      excelParsedData = { tableName: tableName, tableComment: firstTableComment || '', fields: fields };
      document.getElementById('excelTableName').value = tableName;
      document.getElementById('excelTableComment').value = firstTableComment || '';
      document.getElementById('excelFieldsPreview').innerHTML = '<table class="w-full text-[10px]"><tr style="color:var(--text-muted)"><th class="text-left px-1">字段</th><th class="text-left px-1">类型</th><th class="text-left px-1">说明</th></tr>' + fields.map(function(f) { return '<tr><td class="px-1 font-mono" style="color:var(--accent-indigo)">' + f.name + '</td><td class="px-1" style="color:var(--text-muted)">' + f.type + '</td><td class="px-1" style="color:var(--text-secondary)">' + (f.comment || '—') + '</td></tr>'; }).join('') + '</table>';
      document.getElementById('excelPreview').classList.remove('hidden');
      showToast('✅ 解析完成: ' + fields.length + ' 个字段');
    } catch (err) {
      showToast('❌ Excel 解析失败: ' + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

function importFromExcel() {
  if (!excelParsedData) return showToast('请先选择 Excel 文件');
  excelParsedData.tableName = document.getElementById('excelTableName').value.trim() || excelParsedData.tableName;
  excelParsedData.tableComment = document.getElementById('excelTableComment').value.trim();
  if (!excelParsedData.tableName) return showToast('请输入表名');
  // 检查重复
  var dup = dataDict.findIndex(function(t) { return t.tableName === excelParsedData.tableName; });
  if (dup >= 0) dataDict.splice(dup, 1);
  dataDict.push(excelParsedData);
  saveToLocalStorage();
  document.getElementById('importModal').classList.add('hidden');
  document.getElementById('excelPreview').classList.add('hidden');
  document.getElementById('excelFile').value = '';
  var importedName = excelParsedData.tableName;
  excelParsedData = null;
  showToast('✅ 成功导入表: ' + importedName);
  renderAll();
}

function exportExcelTemplate() {
  var wb = XLSX.utils.book_new();
  var ws = XLSX.utils.aoa_to_sheet([
    ['表名', '表描述', '字段名', '字段类型', '字段说明'],
    ['patient', '患者信息表', 'patient_id', 'varchar', '患者ID'],
    ['patient', '患者信息表', 'name', 'varchar', '姓名'],
    ['patient', '患者信息表', 'age', 'int', '年龄']
  ]);
  XLSX.utils.book_append_sheet(wb, ws, '数据字典模板');
  XLSX.writeFile(wb, '数据字典模板.xlsx');
}

// ========== 字段渲染（聚合下拉 + 拖拽排序 + 表*折叠）==========
window._collapsedTables = {};

function collapseTableFields(blockId, tableName) {
  var key = blockId + ':' + tableName;
  window._collapsedTables[key] = !window._collapsedTables[key];
  renderAll();
}

function renderFieldGroup(b, tableName, fieldNames) {
  var t = dataDict.find(function(x) { return x.tableName === tableName; });
  var allFields = t ? t.fields.map(function(f) { return f.name; }) : [];
  var allSelected = allFields.length > 0 && allFields.every(function(fn) { return fieldNames.indexOf(fn) >= 0; });
  var collapseKey = b.id + ':' + tableName;
  var collapsed = window._collapsedTables[collapseKey];
  var aggList = ['COUNT', 'SUM', 'AVG', 'MAX', 'MIN'];

  var html = '<div class="mb-3"><div class="text-xs font-semibold mb-1 flex items-center justify-between" style="color:var(--accent-cyan)">'
    + '<span>' + tableName + '</span>'
    + (allSelected
      ? '<span class="text-[10px] cursor-pointer" style="color:var(--accent-indigo)" onclick="event.stopPropagation();collapseTableFields(\'' + b.id + '\',\'' + tableName + '\')">'
        + (collapsed ? '全部(' + allFields.length + ') ▶' : allFields.length + ' 字段 ▼')
        + '</span>'
      : '')
    + '</div>';

  // 渲染字段列表
  var normalFns = fieldNames.filter(function(fn) { return fn !== '*'; });
  var hasStar = fieldNames.indexOf('*') >= 0;
  var starKey = tableName + '.*';

  if (allSelected && collapsed) {
    html += '<div class="text-xs italic px-2 py-1 cursor-pointer rounded" style="color:var(--accent-cyan);background:rgba(34,211,238,.06);border:1px solid rgba(34,211,238,.15)" onclick="event.stopPropagation();collapseTableFields(\'' + b.id + '\',\'' + tableName + '\')">'
      + '<span class="font-mono font-semibold">' + tableName + '.*</span>'
      + ' <span class="text-[10px]" style="color:var(--accent-indigo)">点击展开</span></div>';
    // 即使折叠也无条件显示 * 条目
    if (hasStar) {
      var starGIdx = b.selectedFields.indexOf(starKey);
      html += '<div class="field-item flex items-center gap-1 px-2 py-1 mb-0.5 text-xs rounded cursor-grab group" style="background:rgba(34,211,238,.06);border:1px solid rgba(34,211,238,.2)" draggable="true"'
        + ' data-field-key="' + starKey + '"'
        + ' ondragstart="handleDragStart(event,\'' + b.id + '\',' + starGIdx + ')"'
        + ' ondragover="handleDragOver(event)"'
        + ' ondrop="handleDrop(event,\'' + b.id + '\',' + starGIdx + ')"'
        + ' ondragend="handleDragEnd(event)"'
        + '>'
        + '<span class="drag-handle text-[10px] cursor-grab select-none leading-none" style="color:var(--accent-indigo)">⋮⋮</span>'
        + '<span class="font-mono flex-1 truncate text-xs font-semibold" style="color:var(--accent-cyan)">' + tableName + '.*</span>'
        + '<span class="text-[10px] px-1 rounded" style="background:rgba(34,211,238,.1);color:var(--accent-cyan)">全部字段</span>'
        + '<span class="del-icon" onclick="event.stopPropagation();toggleFieldInBlock(\'' + b.id + '\',\'' + tableName + '\',\'*\')">✕</span>'
        + '</div>';
    }
  } else {
    for (var i = 0; i < fieldNames.length; i++) {
      var fn = fieldNames[i];
      var k = tableName + '.' + fn;
      var ag = b.fieldAggregates[k] || '';
      var al = b.fieldAliases[k] || '';
      var gIdx = b.selectedFields.indexOf(k);

      if (fn === '*') {
        // 全部字段 (*) 特殊渲染
        html += '<div class="field-item flex items-center gap-1 px-2 py-1 mb-0.5 text-xs rounded cursor-grab group" style="background:rgba(129,140,248,.08);border:1px solid rgba(129,140,248,.25)" draggable="true"'
          + ' data-field-key="' + k + '"'
          + ' ondragstart="handleDragStart(event,\'' + b.id + '\',' + gIdx + ')"'
          + ' ondragover="handleDragOver(event)"'
          + ' ondrop="handleDrop(event,\'' + b.id + '\',' + gIdx + ')"'
          + ' ondragend="handleDragEnd(event)"'
          + '>'
          + '<span class="drag-handle text-[10px] cursor-grab select-none leading-none" style="color:var(--accent-indigo)">⋮⋮</span>'
          + '<span class="font-mono flex-1 truncate text-xs font-semibold" style="color:var(--accent-indigo)">' + tableName + '.*</span>'
          + '<span class="text-[10px] px-1 rounded" style="background:rgba(129,140,248,.15);color:var(--accent-indigo)">全部字段</span>'
          + '<span class="del-icon" onclick="event.stopPropagation();toggleFieldInBlock(\'' + b.id + '\',\'' + tableName + '\',\'*\')">✕</span>'
          + '</div>';
      } else {
        html += '<div class="field-item flex items-center gap-1 px-2 py-1 mb-0.5 text-xs rounded cursor-grab group" style="border:1px solid transparent" draggable="true"'
          + ' data-field-key="' + k + '"'
          + ' ondragstart="handleDragStart(event,\'' + b.id + '\',' + gIdx + ')"'
          + ' ondragover="handleDragOver(event)"'
          + ' ondrop="handleDrop(event,\'' + b.id + '\',' + gIdx + ')"'
          + ' ondragend="handleDragEnd(event)"'
          + '>'
          + '<span class="drag-handle text-[10px] cursor-grab select-none leading-none" style="color:var(--text-muted)">⋮⋮</span>'
          + '<span class="font-mono flex-1 truncate text-xs' + (ag ? ' font-medium' : '') + '" style="color:' + (ag ? 'var(--accent-indigo)' : 'var(--text-secondary)') + '">'
          + (ag ? ag + '(' + fn + ')' : fn)
          + (al ? '<span style="color:var(--accent-indigo);opacity:.7;font-weight:400;margin-left:3px"> AS ' + al + '</span>' : '')
          + '</span>'
          + (function() {
            var opts = '<select class="text-[10px] border rounded px-1 py-0 ' + (ag ? 'min-w-[5rem]' : 'w-16') + ' flex-shrink-0"'
              + ' style="background:#0d1321;color:' + (ag ? 'var(--accent-indigo)' : 'var(--text-muted)') + ';border-color:rgba(148,163,184,.15)"'
              + ' onchange="setAggregateInBlock(\'' + b.id + '\',\'' + k + '\',this.value);event.stopPropagation();"'
              + ' onclick="event.stopPropagation()">'
              + '<option value="">—</option>';
            aggList.forEach(function(a) {
              opts += '<option value="' + a + '"' + (ag === a ? ' selected' : '') + '>' + a + '</option>';
            });
            if (ag) {
              opts += '<option disabled>────────</option>';
              b.selectedFields.forEach(function(sfk) {
                if (sfk !== k && sfk.indexOf('.*') !== sfk.length - 2) {
                  opts += '<option value="→ ' + sfk + '">↪ ' + sfk + '</option>';
                }
              });
            }
            opts += '</select>';
            return opts;
          })()
          + '<span class="del-icon" onclick="event.stopPropagation();toggleFieldInBlock(\'' + b.id + '\',\'' + tableName + '\',\'' + fn + '\')">✕</span>'
          + '</div>';
      }
    }
  }

  // 添加全部字段按钮
  if (!b.selectedFields.includes(starKey)) {
    html += '<div class="text-[10px] cursor-pointer px-2 py-1 mt-1 rounded text-center add-btn"'
      + ' style="border:1px dashed rgba(129,140,248,.3);color:var(--accent-indigo)"'
      + ' onmouseover="this.style.background=\'rgba(129,140,248,.06)\'"'
      + ' onmouseout="this.style.background=\'transparent\'"'
      + ' onclick="event.stopPropagation();addStarField(\'' + b.id + '\',\'' + tableName + '\')">'
      + '➕ 全部字段 (' + tableName + '.*)'
      + '</div>';
  }

  html += '</div>';
  return html;
}

// ========== 拖拽排序 ==========
var dragSourceIndex = -1;
var dragLastTarget = null;

function handleDragStart(e, blockId, index) {
  dragSourceIndex = index;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', '');
  e.target.classList.add('dragging');
  // 创建拖拽幽灵图
  var ghost = e.target.cloneNode(true);
  ghost.style.position = 'absolute';
  ghost.style.top = '-9999px';
  ghost.style.width = e.target.offsetWidth + 'px';
  ghost.style.opacity = '0.7';
  ghost.style.background = '#eef2ff';
  ghost.style.border = '1px solid #6366f1';
  ghost.style.borderRadius = '6px';
  document.body.appendChild(ghost);
  e.dataTransfer.setDragImage(ghost, ghost.offsetWidth / 2, 15);
  setTimeout(function() { document.body.removeChild(ghost); }, 0);
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  // 移除旧目标的指示线
  if (dragLastTarget && dragLastTarget !== e.currentTarget) {
    dragLastTarget.classList.remove('drop-above');
  }
  // 给当前目标加插入指示线
  e.currentTarget.classList.add('drop-above');
  dragLastTarget = e.currentTarget;
}

function handleDrop(e, blockId, targetIndex) {
  e.preventDefault();
  cleanupDragUI();
  if (dragSourceIndex >= 0 && dragSourceIndex !== targetIndex) {
    moveFieldInBlock(blockId, dragSourceIndex, targetIndex);
  }
  dragSourceIndex = -1;
}

function handleDragEnd(e) {
  cleanupDragUI();
  dragSourceIndex = -1;
}

function cleanupDragUI() {
  if (dragLastTarget) dragLastTarget.classList.remove('drop-above');
  dragLastTarget = null;
  // 移除所有可能的残留指示
  var all = document.querySelectorAll('.field-item.drop-above, .field-item.dragging');
  for (var i = 0; i < all.length; i++) {
    all[i].classList.remove('drop-above', 'dragging');
  }
}

function moveFieldInBlock(blockId, fromIndex, toIndex) {
  var b = queryBlocks.find(function(x) { return x.id === blockId; });
  if (!b || fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
  if (fromIndex >= b.selectedFields.length || toIndex >= b.selectedFields.length) return;
  var moved = b.selectedFields.splice(fromIndex, 1)[0];
  b.selectedFields.splice(toIndex, 0, moved);
  saveToLocalStorage();
  renderAll();
}
