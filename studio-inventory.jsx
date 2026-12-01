// Gear · Inventory page — the user's personal gear list.
(function () {
  const { useState, useMemo, useEffect, useRef } = React;
  const S = window.STUDIO_STYLES;
  const T = S.T;
  const R = window.GEAR_ROW;

  function InventoryPage({
    items, projects, activeProjectId,
    density, setDensity,
    onEditItem, onAddToCart, onChangeInvQty,
    groups = [], onCombineIntoGroup, onRenameGroup, onDeleteGroup, onMoveItemToGroup, onMoveItemsToGroup,
    onOpenDatabase, onSearchDatabase, onExportInventory, onShareInventory,
    draggedId, setDraggedId, draggedGroupId, setDraggedGroupId,
    hoverCart, setHoverCart,
  }) {
    const activeProject = projects.find(p => p.id === activeProjectId);
    const [query, setQuery] = useState('');
    // Either 'all' or a category name. Groups are not chip filters anymore;
    // they show as inline section cards within the list.
    const [filter, setFilter] = useState('all');
    const [selected, setSelected] = useState(new Set());
    const [editMode, setEditMode] = useState(false);
    const [groupMenu, setGroupMenu] = useState(false); // "Move to group" menu open
    // Row currently being hovered during a drag, for the "drop here to group" highlight.
    const [hoverRowId, setHoverRowId] = useState(null);
    // The group whose name input should be focused (set when a group is just created).
    const [editingGroupId, setEditingGroupId] = useState(null);
    const groupInputRefs = useRef({});
    // Group ids the user has manually collapsed (in-memory, per page mount).
    const [collapsedGroups, setCollapsedGroups] = useState(new Set());
    // Every collapsible section: each group plus the ungrouped Items bucket.
    const sectionKeys = [...groups.map(g => g.id), '_ungrouped'];
    const allCollapsed = sectionKeys.every(k => collapsedGroups.has(k));
    const toggleAllSections = () => setCollapsedGroups(allCollapsed ? new Set() : new Set(sectionKeys));
    const toggleGroupCollapse = (id) => setCollapsedGroups(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
    // Drag highlight is mutually-exclusive between three zones — the scroll
    // page background, an individual group card, or a single row in the
    // ungrouped Items section. Each handler sets its own and clears the
    // others so only one outline shows at a time, Finder-style.
    const [hoverCardId, setHoverCardId] = useState(null);
    const [hoverPage, setHoverPage] = useState(false);

    // Auto-focus the name field whenever editingGroupId changes (used right
    // after dropping items together to create a new group).
    useEffect(() => {
      if (editingGroupId && groupInputRefs.current[editingGroupId]) {
        const el = groupInputRefs.current[editingGroupId];
        el.focus();
        el.select();
      }
    }, [editingGroupId]);

    const rowH = R.rowH(density);
    // Photo | item | category | quantity (with − / + while editing).
    const invCols = `${rowH}px minmax(0, 1fr) 130px ${editMode ? 130 : 64}px`;

    const filtered = useMemo(() => {
      const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
      const r = items.filter(it => {
        if (filter !== 'all' && it.category !== filter) return false;
        if (tokens.length > 0) {
          const hay = (it.name + ' ' + (it.brand || '') + ' ' + (it.serial || '') + ' ' + (it.model || '') + ' ' + (it.category || '')).toLowerCase();
          if (!tokens.every(t => hay.includes(t))) return false;
        }
        return true;
      });
      r.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
      return r;
    }, [items, query, filter]);

    // Bucket filtered items into per-group lists + an ungrouped bucket.
    const sections = useMemo(() => {
      const itemToGroup = new Map();
      groups.forEach(g => g.itemIds.forEach(id => itemToGroup.set(id, g.id)));
      const groupItems = {};
      groups.forEach(g => { groupItems[g.id] = []; });
      const ungrouped = [];
      filtered.forEach(it => {
        const gid = itemToGroup.get(it.id);
        if (gid && groupItems[gid]) groupItems[gid].push(it);
        else ungrouped.push(it);
      });
      return { groupItems, ungrouped };
    }, [filtered, groups]);

    const toggleSel = (id) => setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

    // Selected items go into a group in one step — no dragging across a long list.
    const moveSelected = (groupId, newName) => {
      if (!onMoveItemsToGroup || selected.size === 0) return;
      const target = onMoveItemsToGroup(Array.from(selected), groupId, newName);
      if (target) setCollapsedGroups(prev => { const next = new Set(prev); next.delete(target); return next; });
      setSelected(new Set());
      setGroupMenu(false);
    };
    const newGroupFromSelected = () => {
      const name = window.prompt(`Name the new group (${selected.size} item${selected.size > 1 ? 's' : ''})`, '');
      if (name && name.trim()) moveSelected(null, name.trim());
    };

    const cats = useMemo(() => {
      const seen = new Set(['All']);
      items.forEach(it => { if (it.category) seen.add(it.category); });
      return Array.from(seen);
    }, [items]);

    // Item row. `inGroup=true` means this row lives inside a group card —
    // drop events should pass through to the card so the whole card lights up
    // (Finder-style) rather than the individual row. Rows in the ungrouped
    // Items section keep the per-row combine target behavior because that's
    // the only place where dragging item-onto-item creates a new group.
    const renderRow = (it, opts) => {
      const inGroup = !!(opts && opts.inGroup);
      const ownedQty = it.qty || 1;
      const isSel = editMode && selected.has(it.id);
      const isRowDropTarget = !inGroup && draggedId && draggedId !== it.id && hoverRowId === it.id && !editMode;
      const rowBg = isSel ? '#fff3ed' : T.paper;

      return (
        <div key={it.id}
             draggable={!editMode}
             onClick={() => { if (editMode) toggleSel(it.id); }}
             onDragStart={(e) => { if (!editMode) { setDraggedId(it.id); e.dataTransfer.effectAllowed = 'copy'; } }}
             onDragEnd={() => { setDraggedId(null); setHoverCart(false); setHoverRowId(null); setHoverCardId(null); setHoverPage(false); }}
             onDragOver={inGroup ? undefined : (e) => {
               if (draggedId && draggedId !== it.id && !editMode) {
                 e.preventDefault();
                 e.stopPropagation();
                 if (hoverRowId !== it.id) setHoverRowId(it.id);
                 if (hoverPage) setHoverPage(false);
                 if (hoverCardId) setHoverCardId(null);
               }
             }}
             onDragLeave={inGroup ? undefined : (e) => {
               if (!e.currentTarget.contains(e.relatedTarget)) setHoverRowId(prev => prev === it.id ? null : prev);
             }}
             onDrop={inGroup ? undefined : (e) => {
               if (draggedId && draggedId !== it.id && !editMode && onCombineIntoGroup) {
                 e.preventDefault();
                 e.stopPropagation();
                 const result = onCombineIntoGroup(draggedId, it.id);
                 setDraggedId(null);
                 setHoverRowId(null);
                 setHoverCart(false);
                 setHoverPage(false);
                 if (result && result.isNew) setEditingGroupId(result.id);
               }
             }}
             style={{
               display: 'grid',
               gridTemplateColumns: invCols,
               borderBottom: `1px solid ${T.ink}`,
               height: rowH,
               background: isRowDropTarget ? '#fff3ed' : (draggedId === it.id ? T.paperLight : rowBg),
               opacity: draggedId === it.id ? 0.5 : 1,
               outline: isSel ? `2px solid ${T.orange}` : (isRowDropTarget ? `2px solid ${T.orange}` : 'none'),
               outlineOffset: '-2px',
               cursor: editMode ? 'pointer' : 'grab',
               transition: 'background .08s, outline-color .08s',
             }}
             onMouseEnter={(e) => { if (!isSel && !isRowDropTarget) e.currentTarget.style.background = '#e2dbd2'; }}
             onMouseLeave={(e) => { if (!isSel && !isRowDropTarget) e.currentTarget.style.background = rowBg; }}>

          <div style={R.kitImgCell}>
            <img src={window.GEAR.itemImage(it)} onError={(e) => { e.currentTarget.src = window.GEAR_PLACEHOLDER(it.category); }} style={R.kitImg} alt="" />
          </div>
          <div style={{ ...R.kitCell, padding: '0 14px' }} title={it.name}>
            <span style={R.kitName}>{it.name}</span>
          </div>
          <div style={{ ...R.kitCell, ...R.kitCat }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.category}</span>
          </div>
          {/* ×N, with − and + either side in edit mode */}
          <div style={{ display: 'grid', gridTemplateColumns: editMode ? '1fr 56px 1fr' : '1fr' }} onClick={editMode ? (e => e.stopPropagation()) : undefined}>
            {editMode && <button onClick={(e) => { e.stopPropagation(); onChangeInvQty && onChangeInvQty(it.id, -1); }} title={ownedQty <= 1 ? 'Remove from inventory' : 'Decrease'} style={R.kitStepBtn} {...R.kitStepHover}>−</button>}
            <span style={R.kitCount(editMode)}>×{ownedQty}</span>
            {editMode && <button onClick={(e) => { e.stopPropagation(); onChangeInvQty && onChangeInvQty(it.id, 1); }} title="Increase" style={R.kitStepBtn} {...R.kitStepHover}>+</button>}
          </div>
        </div>
      );
    };

    // Section card: header + list of rows. Optionally an inline editable name
    // for groups; static label for the ungrouped bucket.
    const renderSection = ({ key, group, label, rows, collapsible = true }) => {
      if (rows.length === 0 && !group) return null; // skip empty ungrouped section
      const totalQty = rows.reduce((s, it) => s + (it.qty || 1), 0);
      const cardKey = group ? group.id : key;
      const collapsed = collapsible && collapsedGroups.has(cardKey);
      // Only real group cards outline as a drop target. The ungrouped Items
      // card hands its drops through to the page-background drop zone so the
      // "release from group" gesture lights up the whole middle page.
      const isCardDropTarget = !!group && !!draggedId && hoverCardId === cardKey && !editMode;
      const cardDragHandlers = group ? {
        onDragOver: (e) => {
          if (draggedId && !editMode) {
            e.preventDefault();
            e.stopPropagation();
            if (hoverCardId !== cardKey) setHoverCardId(cardKey);
            if (hoverPage) setHoverPage(false);
            if (hoverRowId) setHoverRowId(null);
          }
        },
        onDragLeave: (e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setHoverCardId(prev => prev === cardKey ? null : prev);
          }
        },
        onDrop: (e) => {
          if (draggedId && !editMode && onMoveItemToGroup) {
            e.preventDefault();
            e.stopPropagation();
            onMoveItemToGroup(draggedId, group.id);
            setDraggedId(null);
            setHoverCardId(null);
            setHoverRowId(null);
            setHoverPage(false);
            setHoverCart(false);
          }
        },
      } : {};
      return (
        <div key={key}
             {...cardDragHandlers}
             style={{ background: T.paper, outline: isCardDropTarget ? `3px solid ${T.orange}` : 'none', outlineOffset: -2, transition: 'outline-color .12s' }}>
          {/* Header — clicking the bar (anywhere except the rename input)
              toggles collapse. The chevron button still works as a discrete
              control; both call stopPropagation so we don't double-toggle.
              The bar is also a drag source: dragging a group header to the
              cart panel adds every item in that group to the active project. */}
          <div onClick={() => { if (collapsible) toggleGroupCollapse(cardKey); }}
               draggable={group ? !editMode : false}
               onDragStart={(e) => {
                 if (!group || editMode) return;
                 setDraggedGroupId && setDraggedGroupId(group.id);
                 // Clear any single-item drag state so the cart's onDrop
                 // routes through the group path, not the per-item path.
                 setDraggedId && setDraggedId(null);
                 try {
                   e.dataTransfer.effectAllowed = 'copy';
                   // Firefox + some Chromium configs refuse to fire the drop
                   // event when dataTransfer is otherwise empty.
                   e.dataTransfer.setData('text/plain', 'group:' + group.id);
                 } catch (err) { /* dataTransfer can throw if called too late */ }
               }}
               onDragEnd={() => {
                 setDraggedGroupId && setDraggedGroupId(null);
                 setHoverCart && setHoverCart(false);
               }}
               style={{ ...R.kitBar, padding: '4px 10px 4px 14px', cursor: group && !editMode ? 'grab' : (collapsible ? 'pointer' : 'default'), userSelect: 'none', opacity: draggedGroupId === (group && group.id) ? 0.5 : 1 }}>
            {(() => {
              if (!group) return <span style={{ flex: 1 }}>{label}</span>;
              // Names are only renamable when (a) the group was just created
              // and is waiting for its initial name, or (b) the user has the
              // Edit toggle on. Outside those it renders as plain text so
              // accidental clicks don't put the input into edit mode.
              const editable = editMode || editingGroupId === group.id;
              if (!editable) {
                return <span style={{ flex: 1, padding: '2px 0' }}>{group.name}</span>;
              }
              return (
                <input
                  ref={el => { if (el) groupInputRefs.current[group.id] = el; else delete groupInputRefs.current[group.id]; }}
                  defaultValue={group.name}
                  key={group.id + ':' + group.name /* re-mount when name changes externally */}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  onBlur={(e) => {
                    const v = (e.target.value || '').trim();
                    if (v && v !== group.name) onRenameGroup && onRenameGroup(group.id, v);
                    if (!v) e.target.value = group.name;
                    setEditingGroupId(prev => prev === group.id ? null : prev);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.target.blur();
                    if (e.key === 'Escape') { e.target.value = group.name; e.target.blur(); }
                  }}
                  // Field styling makes it obvious the name is editable when the user is in Edit mode.
                  style={{ flex: 1, minWidth: 0, background: '#fff', border: `1px solid ${T.paperEdge}`, outline: 'none', fontFamily: S.mono, fontSize: 10, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.ink, padding: '5px 10px' }}
                />
              );
            })()}
            <span style={{ fontFamily: S.mono, fontSize: 11, color: T.orange }}>{totalQty}</span>
            {editMode && rows.length > 0 && (
              <button onClick={(e) => { e.stopPropagation(); setSelected(prev => new Set([...prev, ...rows.map(it => it.id)])); }}
                      title="Select every item in this section"
                      style={{ border: `1px solid ${T.paperEdge}`, background: '#fff', color: T.ink, cursor: 'pointer', fontFamily: S.mono, fontSize: 9, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '4px 8px' }}>Select</button>
            )}
            {group && editMode && (
              <button onClick={(e) => { e.stopPropagation(); if (window.confirm(`Delete group "${group.name}"? Items stay in inventory.`)) onDeleteGroup && onDeleteGroup(group.id); }}
                      title="Delete group"
                      style={{ width: 22, height: 22, border: 'none', background: 'rgba(196,74,44,0.25)', color: '#ff8a6a', cursor: 'pointer', fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>
            )}
            {collapsible && (
              <button onClick={(e) => { e.stopPropagation(); toggleGroupCollapse(cardKey); }}
                      title={collapsed ? 'Expand' : 'Collapse'} aria-expanded={!collapsed}
                      style={{ width: 22, height: 22, border: 'none', background: 'rgba(255,255,255,0.1)', color: '#fff', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* Chevron: points down when open, right when collapsed. */}
                <svg width="10" height="10" viewBox="0 0 10 10" style={{ transition: 'transform .15s', transform: collapsed ? 'rotate(-90deg)' : 'none' }}>
                  <path d="M2 3.5 L5 6.5 L8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>
          {!collapsed && (
            <div>
              {rows.length === 0 ? (
                <div style={{ padding: '20px 18px', fontFamily: S.mono, fontSize: 11, color: T.textMute, letterSpacing: '0.06em', textTransform: 'uppercase' }}>No items match the current filter</div>
              ) : rows.map(it => renderRow(it, { inGroup: !!group }))}
            </div>
          )}
        </div>
      );
    };

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={R.pageHead}>
          <div style={R.pageTitle}>Inventory</div>
          <div style={R.countChip}>{filtered.length} of {items.length}</div>
          <div style={{ position: 'relative', flex: 1, minWidth: 130, maxWidth: 380, marginRight: 'auto' }}>
            <input style={R.headSearch(!!query)}
                   placeholder="Search..."
                   value={query} onChange={e => setQuery(e.target.value)} />
            <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>⌕</span>
            {query && (
              <button onClick={() => setQuery('')} title="Clear" type="button"
                      style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', width: 20, height: 20, border: 'none', background: 'rgba(255,255,255,0.12)', color: '#fff', cursor: 'pointer', fontSize: 12, lineHeight: 1, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            )}
          </div>
          <button style={R.editToggleBtn(editMode)} onClick={() => { setEditMode(e => !e); setSelected(new Set()); }}>
            {editMode ? '✕ Done' : '✎ Edit'}
          </button>
          <div style={R.densityToggle}>
            <button onClick={() => setDensity('tight')} style={R.densityBtn(density === 'tight')} title="Compact list">≡</button>
            <button onClick={() => setDensity('comfortable')} style={R.densityBtn(density === 'comfortable')} title="Large list">▤</button>
          </div>
          {onShareInventory && (
            <button style={R.headBtn} onClick={onShareInventory} title="Get a link anyone can open, no account needed">Share</button>
          )}
          {onExportInventory && (
            <button style={R.headBtn} onClick={onExportInventory}>Export PDF</button>
          )}
          <button style={S.btnP} onClick={onOpenDatabase}>+ Add Item</button>
        </div>

        {editMode && (
          <div style={{ background: T.ink, color: '#fff', padding: '10px 28px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0, position: 'relative', zIndex: 5 }}>
            <div style={{ fontFamily: S.mono, fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)' }}>
              {selected.size > 0 ? `${selected.size} item${selected.size > 1 ? 's' : ''} selected` : 'Click items to select them'}
            </div>
            <button style={barGhost} onClick={() => setSelected(new Set(filtered.map(it => it.id)))}>
              Select all{filtered.length !== items.length ? ' shown' : ''} · {filtered.length}
            </button>
            {selected.size > 0 && (
              <React.Fragment>
                <div style={{ width: 1, height: 16, background: 'rgba(255,255,255,0.15)' }} />
                <div style={{ position: 'relative' }}>
                  <button style={{ ...barSolid, background: '#fff', color: T.ink }} onClick={() => setGroupMenu(m => !m)} aria-expanded={groupMenu}>
                    Move to group ▾
                  </button>
                  {groupMenu && (
                    <React.Fragment>
                      <div style={{ position: 'fixed', inset: 0, zIndex: 1 }} onClick={() => setGroupMenu(false)} />
                      <div role="menu" style={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, zIndex: 2, background: '#fff', color: T.ink, border: `1px solid ${T.paperEdge}`, boxShadow: '0 12px 32px rgba(0,0,0,0.18)', minWidth: 240, maxHeight: 320, overflowY: 'auto', padding: 4 }}>
                        <button role="menuitem" style={{ ...menuItem, color: T.orange, fontWeight: 600 }} onClick={newGroupFromSelected}>+ New group…</button>
                        {groups.length > 0 && <div style={{ height: 1, background: '#e2d9cd', margin: '4px 0' }} />}
                        {groups.map(g => (
                          <button key={g.id} role="menuitem" style={menuItem} onClick={() => moveSelected(g.id)}>
                            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</span>
                            <span style={{ fontFamily: S.mono, fontSize: 10, color: T.textMute }}>{g.itemIds.length}</span>
                          </button>
                        ))}
                        {groups.length > 0 && (
                          <React.Fragment>
                            <div style={{ height: 1, background: '#e2d9cd', margin: '4px 0' }} />
                            <button role="menuitem" style={{ ...menuItem, color: T.textMute }} onClick={() => moveSelected(null)}>Remove from group</button>
                          </React.Fragment>
                        )}
                      </div>
                    </React.Fragment>
                  )}
                </div>
                <button style={barSolid}
                  onClick={() => { selected.forEach(id => onAddToCart(id)); setSelected(new Set()); }}>
                  + Add to {activeProject ? activeProject.name : 'project'}
                </button>
                <div style={{ flex: 1 }} />
                <button style={barGhost} onClick={() => setSelected(new Set())}>✕ Clear</button>
              </React.Fragment>
            )}
          </div>
        )}

        <div style={R.catRow}>
          <button onClick={() => setFilter('all')} style={R.catChip(filter === 'all')}>
            All<span style={{ marginLeft: 6, opacity: 0.6, fontFamily: S.mono, fontSize: 9 }}>{items.length}</span>
          </button>
          {cats.filter(c => c !== 'All').map(c => (
            <button key={c} onClick={() => setFilter(c)} style={R.catChip(filter === c)}>
              {c}<span style={{ marginLeft: 6, opacity: 0.6, fontFamily: S.mono, fontSize: 9 }}>{items.filter(i => i.category === c).length}</span>
            </button>
          ))}
          {/* Collapse or expand every section at once (hidden while searching,
              when results are one flat list). */}
          {!query.trim() && sectionKeys.length > 0 && (
            <button onClick={toggleAllSections} title={allCollapsed ? 'Expand all groups' : 'Collapse all groups'}
                    style={{ ...R.catChip(false), marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <svg width="10" height="10" viewBox="0 0 10 10" style={{ transition: 'transform .15s', transform: allCollapsed ? 'rotate(-90deg)' : 'none' }}>
                <path d="M2 3.5 L5 6.5 L8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {allCollapsed ? 'Expand all' : 'Collapse all'}
            </button>
          )}
        </div>

        <div
          style={{ flex: 1, overflowY: 'auto', background: T.paper, boxShadow: hoverPage ? `inset 0 0 0 3px ${T.orange}` : 'none', transition: 'box-shadow .12s' }}
          onDragOver={(e) => {
            // Page-background drop target. The group cards stopPropagation on
            // their dragover, so we only ever see drags over the empty space
            // around them — exactly the "release this item from its group"
            // gesture the user wants.
            if (draggedId && !editMode) {
              e.preventDefault();
              if (!hoverPage) setHoverPage(true);
              if (hoverCardId) setHoverCardId(null);
              if (hoverRowId) setHoverRowId(null);
            }
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setHoverPage(false);
          }}
          onDrop={(e) => {
            if (draggedId && !editMode && onMoveItemToGroup) {
              e.preventDefault();
              onMoveItemToGroup(draggedId, null);
              setDraggedId(null);
              setHoverPage(false);
              setHoverCardId(null);
              setHoverRowId(null);
              setHoverCart(false);
            }
          }}
        >
          {items.length === 0 ? (
            <div style={{ padding: '60px 40px', textAlign: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                <div style={{ fontSize: 38, opacity: 0.25 }}>▣</div>
                <div style={{ fontSize: 16, color: T.ink, fontFamily: 'Inter, sans-serif', fontWeight: 600 }}>Your inventory is empty</div>
                <div style={{ fontSize: 12, maxWidth: 360, lineHeight: 1.5, fontFamily: 'Inter, sans-serif', color: T.textMute }}>Browse the Database to find and add gear to your personal inventory.</div>
                <button style={{ ...S.btnP, marginTop: 6 }} onClick={onOpenDatabase}>Browse Database</button>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '60px 40px', textAlign: 'center', color: T.textMute, fontFamily: S.mono, fontSize: 13 }}>
              {query.trim() ? `Nothing in your inventory matches “${query.trim()}”.` : 'No items match. Try clearing filters.'}
              {query.trim() && onSearchDatabase && (
                <div style={{ marginTop: 16 }}>
                  <button style={S.btnP} onClick={() => onSearchDatabase(query.trim())}>Search the database for “{query.trim()}” →</button>
                </div>
              )}
            </div>
          ) : <React.Fragment>
            <div style={{ ...R.kitHeadRow, gridTemplateColumns: invCols }}>
              <div style={R.kitHeadCell}></div>
              <div style={R.kitHeadCell}>Item</div>
              <div style={R.kitHeadCell}>Category</div>
              <div style={{ ...R.kitHeadCell, borderRight: 'none', justifyContent: 'center' }}>Qty</div>
            </div>
            {query.trim() ? (
              // Searching: one flat list of matches, no group sections.
              renderSection({ key: '_results', label: `Results · ${filtered.length}`, rows: filtered, collapsible: false })
            ) : <React.Fragment>
              {/* One section per group. When a filter is active, hide groups
                  that have no matching items (no more "No items match the
                  current filter" empty section). With no filter we still show
                  every group so the user can manage them. */}
              {groups.map(g => {
                const sectionRows = sections.groupItems[g.id] || [];
                if (sectionRows.length === 0 && filter !== 'all') return null;
                return renderSection({ key: g.id, group: g, rows: sectionRows });
              }).filter(Boolean)}
              {/* Ungrouped fallback */}
              {renderSection({
                key: '_ungrouped',
                label: 'Items',
                rows: sections.ungrouped,
              })}
            </React.Fragment>}
          </React.Fragment>}
        </div>
      </div>
    );
  }

  const barSolid = { background: T.orange, color: '#fff', border: 'none', padding: '7px 16px', fontSize: 11, fontFamily: S.mono, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.06em', textTransform: 'uppercase' };
  const barGhost = { background: 'transparent', color: 'rgba(255,255,255,0.6)', border: 'none', padding: '7px 10px', fontSize: 11, fontFamily: S.mono, cursor: 'pointer', letterSpacing: '0.06em', textTransform: 'uppercase' };
  const menuItem = { display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '8px 10px', fontSize: 13, fontFamily: S.sans, textTransform: 'uppercase', color: T.ink, cursor: 'pointer' };

  window.STUDIO_INVENTORY = InventoryPage;
})();
