// Gear · Supabase client + data layer.
//
// Equipment table (read-only reference catalog):
//   UUID        uuid PK
//   name        text
//   image_url   text
//   category    text
//
// Projects table (per-user, RLS-protected):
//   id          text PK
//   user_id     uuid FK → auth.users
//   name        text
//   client      text
//   status      text  ('planning' | 'active' | 'wrapped')
//   shoot       text
//   location    text
//   items       jsonb (array of equipment UUIDs)
//   created_at  timestamptz
//
// User inventory table (per-user, RLS-protected):
//   id           uuid PK
//   user_id      uuid FK → auth.users
//   equipment_id uuid FK → equipment.UUID
//   name         text
//   image_url    text
//   category     text
//   qty          int
//   status       text
//   created_at   timestamptz

function __readStoredConfig() {
  try {
    const raw = localStorage.getItem('gear.supabase');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.url || parsed.anonKey)) return parsed;
    }
  } catch (e) {}
  return null;
}

// "Keep me signed in". Remembered logins (the default) live in localStorage
// and survive closing the browser; otherwise the app's and Supabase's session
// copies go in sessionStorage and end with the browser session.
window.GEAR_AUTH = {
  remember() {
    try { return localStorage.getItem('gear.remember') !== '0'; } catch (e) { return true; }
  },
  setRemember(on) {
    try {
      localStorage.setItem('gear.remember', on ? '1' : '0');
      if (!on) {
        // Drop any remembered login so it can't outlive this browser session.
        Object.keys(localStorage)
          .filter(k => k === 'gear.user' || k === 'gear.session' || k.startsWith('sb-'))
          .forEach(k => localStorage.removeItem(k));
      }
    } catch (e) {}
  },
  storage() { return this.remember() ? window.localStorage : window.sessionStorage; },
};

const __stored = __readStoredConfig();
window.SUPABASE_CONFIG = __stored || {
  url: '',
  anonKey: '',
};

// Inventory and kit-list rows keep a copy of the catalog item's name, image and
// category. The catalog wins: this refreshes every linked row from it.
// Rows link through equipment_id; pre-refactor rows use the catalog id as their
// own id. Custom items match nothing and are left alone. Returns the same array
// when nothing changed, so it is safe to call from a state effect.
window.GEAR_LINK_ROWS = function (rows, byId) {
  let changed = false;
  const next = rows.map(row => {
    const c = byId.get(row.equipment_id || row.id);
    if (!c) return row;
    const name = c.name || row.name;
    const category = c.category || row.category;
    const image_url = c.image_url || null;
    if (name === row.name && category === row.category && image_url === (row.image_url || null)) return row;
    changed = true;
    return { ...row, name, category, image_url };
  });
  return changed ? next : rows;
};

(function () {
  // Read live each call — the module-load value of SUPABASE_CONFIG may be
  // empty on first run (before App's catalog effect writes it), so a captured
  // closure would silently no-op every DB call until the next reload.
  const isEnabled = () => {
    const c = window.SUPABASE_CONFIG;
    return !!(c && c.url && c.anonKey && window.supabase);
  };

  // Build a Supabase client. If a session is provided, it injects the user's
  // access token so RLS policies apply correctly.
  function makeClient(session) {
    const c = window.SUPABASE_CONFIG;
    const headers = session
      ? { Authorization: `Bearer ${session.access_token}` }
      : {};
    return window.supabase.createClient(c.url, c.anonKey, {
      global: { headers },
    });
  }

  window.GEAR_DB = {
    get enabled() { return isEnabled(); },
    get mode() { return isEnabled() ? 'supabase' : 'local'; },

    // ── Equipment catalog (public read, no auth needed) ──────────────────
    async loadEquipment(onPage) {
      if (!isEnabled()) return window.GEAR_ITEMS;
      const sb = makeClient(null);
      const PAGE = 1000;
      const all = [];
      let from = 0;
      while (true) {
        const { data, error } = await sb
          .from('equipment')
          .select('UUID, name, image_url, category')
          .order('name', { ascending: true })
          .range(from, from + PAGE - 1);
        if (error) {
          console.warn('[GEAR_DB] equipment load failed, using fallback:', error.message);
          return all.length ? all : window.GEAR_ITEMS;
        }
        if (!data || data.length === 0) break;
        // Normalise UUID → id so the rest of the app works uniformly
        const normalised = data.map(r => ({
          ...r,
          id: r.UUID,
        }));
        all.push(...normalised);
        if (typeof onPage === 'function') onPage(all.slice());
        if (data.length < PAGE) break;
        from += PAGE;
      }
      return all;
    },

    // ── Discover (public editorial picks, edited in Supabase) ─────────────
    async loadDiscover() {
      if (!isEnabled()) return [];
      const { data, error } = await makeClient(null)
        .from('discover_items')
        .select('*')
        .eq('published', true)
        .order('sort', { ascending: true })
        .order('announced', { ascending: false });
      if (error) throw new Error(error.message);
      return data || [];
    },

    // ── Projects (user-scoped, requires session) ─────────────────────────
    async loadProjects(session) {
      if (!isEnabled() || !session) return window.GEAR_PROJECTS;
      const sb = makeClient(session);
      const { data, error } = await sb
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });
      // Throw on actual query errors instead of returning sample data — letting
      // the caller decide whether to override existing state. Returning the
      // sample list here used to silently wipe a real (saved) project list.
      if (error) throw new Error(error.message);
      return (data || []).map(p => ({ ...p, items: p.items || [] }));
    },

    async saveProject(project, session) {
      if (!isEnabled() || !session) return project;
      const sb = makeClient(session);
      // Destructure out `items` — kit list is stored in project_items table, not here
      const { items, ...projectRow } = project;
      const { data, error } = await sb
        .from('projects')
        .upsert({ ...projectRow, user_id: session.user.id })
        .select()
        .single();
      // Throw so callers can react — e.g. a plan-limit rejection from the
      // enforce_plan_limits trigger ("plan_limit:projects:5").
      if (error) throw new Error(error.message);
      return data || project;
    },

    async deleteProject(projectId, session) {
      if (!isEnabled() || !session) return;
      const sb = makeClient(session);
      const { error } = await sb
        .from('projects')
        .delete()
        .eq('id', projectId);
      if (error) console.warn('[GEAR_DB] deleteProject:', error.message);
    },

    // ── User inventory (user-scoped, requires session) ───────────────────
    async loadInventory(session) {
      if (!isEnabled() || !session) return [];
      const sb = makeClient(session);
      const { data, error } = await sb
        .from('user_inventory')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.warn('[GEAR_DB] inventory load failed:', error.message);
        return [];
      }
      return (data || []).map(r => ({ ...r, id: r.id }));
    },

    async saveInventoryItem(item, session) {
      if (!isEnabled() || !session) return item;
      const sb = makeClient(session);
      // Send only columns the user_inventory table actually has — passing
      // extras (brand, model, serial, value, location) makes the row
      // rejected by Postgres. If you add those columns to your schema later,
      // include them here too.
      const payload = {
        id: item.id,
        user_id: session.user.id,
        equipment_id: item.equipment_id || null,
        name: item.name,
        image_url: item.image_url || null,
        category: item.category || null,
        qty: item.qty || 1,
        status: item.status || 'available',
      };
      const { data, error } = await sb
        .from('user_inventory')
        .upsert(payload)
        .select()
        .single();
      if (error) throw new Error(error.message); // includes plan-limit rejections
      return data || item;
    },

    async deleteInventoryItem(itemId, session) {
      if (!isEnabled() || !session) return;
      const sb = makeClient(session);
      const { error } = await sb
        .from('user_inventory')
        .delete()
        .eq('id', itemId);
      if (error) console.warn('[GEAR_DB] deleteInventoryItem:', error.message);
    },

    // ── Project items (per-project gear list, requires session) ──────────
    async loadProjectItems(projectId, session) {
      if (!isEnabled() || !session) return [];
      const sb = makeClient(session);
      const { data, error } = await sb
        .from('project_items')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });
      if (error) {
        console.warn('[GEAR_DB] loadProjectItems:', error.message);
        return [];
      }
      return data || [];
    },

    // Insert a new project_items row. Caller is responsible for deciding
    // INSERT vs UPDATE based on local state — that lets the UI use a single
    // roundtrip per add (and a single UPDATE for "increment" cases).
    // Pass `clientId` to use a client-generated UUID; this lets the optimistic
    // row already have its final id, avoiding a temp-row remount on replace.
    async addProjectItem(projectId, equipment, session, clientId) {
      if (!isEnabled() || !session) return null;
      const sb = makeClient(session);
      const payload = {
        project_id: projectId,
        equipment_id: equipment.id,
        name: equipment.name,
        image_url: equipment.image_url,
        category: equipment.category,
        qty: 1,
      };
      if (clientId) payload.id = clientId;
      const { data, error } = await sb
        .from('project_items')
        .insert(payload)
        .select()
        .single();
      if (error) console.warn('[GEAR_DB] addProjectItem insert:', error.message);
      return data || null;
    },

    async updateProjectItemQty(itemId, qty, session) {
      if (!isEnabled() || !session) return;
      const sb = makeClient(session);
      if (qty <= 0) {
        // Remove the row entirely when qty reaches zero
        const { error } = await sb
          .from('project_items')
          .delete()
          .eq('id', itemId);
        if (error) console.warn('[GEAR_DB] updateProjectItemQty delete:', error.message);
      } else {
        const { error } = await sb
          .from('project_items')
          .update({ qty })
          .eq('id', itemId);
        if (error) console.warn('[GEAR_DB] updateProjectItemQty update:', error.message);
      }
    },

    async deleteProjectItem(itemId, session) {
      if (!isEnabled() || !session) return;
      const sb = makeClient(session);
      const { error } = await sb
        .from('project_items')
        .delete()
        .eq('id', itemId);
      if (error) console.warn('[GEAR_DB] deleteProjectItem:', error.message);
    },

    // ── Inventory groups (per-user labels that wrap a set of item ids) ───
    // Schema (run once in Supabase SQL editor):
    //   create table user_groups (
    //     id text primary key,
    //     user_id uuid references auth.users(id) on delete cascade,
    //     name text not null,
    //     item_ids jsonb default '[]'::jsonb,
    //     created_at timestamptz default now()
    //   );
    //   alter table user_groups enable row level security;
    //   create policy "own groups" on user_groups for all
    //     using (auth.uid() = user_id) with check (auth.uid() = user_id);
    async loadGroups(session) {
      if (!isEnabled() || !session) return [];
      const sb = makeClient(session);
      const { data, error } = await sb
        .from('user_groups')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.warn('[GEAR_DB] loadGroups:', error.message);
        return [];
      }
      return (data || []).map(g => ({ id: g.id, name: g.name, itemIds: g.item_ids || [] }));
    },

    async saveGroup(group, session) {
      if (!isEnabled() || !session) return group;
      const sb = makeClient(session);
      const { data, error } = await sb
        .from('user_groups')
        .upsert({
          id: group.id,
          user_id: session.user.id,
          name: group.name,
          item_ids: group.itemIds || [],
        })
        .select()
        .single();
      if (error) console.warn('[GEAR_DB] saveGroup:', error.message);
      return data ? { id: data.id, name: data.name, itemIds: data.item_ids || [] } : group;
    },

    // ── Feedback (insert-only; read in the Supabase dashboard) ──────────
    async sendFeedback(fb, session) {
      if (!isEnabled() || !session) throw new Error('Sign in to send feedback.');
      const sb = makeClient(session);
      const { error } = await sb.from('feedback').insert({
        user_id: session.user.id,
        kind: fb.kind,
        message: fb.message,
        email: fb.canContact ? (fb.email || null) : null,
        can_contact: !!fb.canContact,
        page: fb.page || null,
        user_agent: (navigator.userAgent || '').slice(0, 300),
      });
      if (error) throw new Error(error.message);
    },

    async deleteGroup(groupId, session) {
      if (!isEnabled() || !session) return;
      const sb = makeClient(session);
      const { error } = await sb
        .from('user_groups')
        .delete()
        .eq('id', groupId);
      if (error) console.warn('[GEAR_DB] deleteGroup:', error.message);
    },

    // ── Share links (supabase/migrations/20261119150000_shared_lists.sql) ──
    // One link per project. The public page itself is api/share.js; these are
    // the owner's controls, protected by row-level security.
    // projectId null + kind 'inventory' = the user's whole-inventory link.
    async loadShare(projectId, session, kind = 'project') {
      if (!isEnabled() || !session) return null;
      const sb = makeClient(session);
      let q = sb.from('shared_lists').select('*');
      q = kind === 'inventory' ? q.eq('kind', 'inventory') : q.eq('project_id', projectId);
      const { data, error } = await q.maybeSingle();
      if (error) throw new Error(error.message);
      return data || null;
    },

    async createShare(projectId, session, kind = 'project', title = '') {
      if (!isEnabled() || !session) throw new Error('Sign in to share a kit list.');
      const sb = makeClient(session);
      const { data, error } = await sb
        .from('shared_lists')
        .insert(kind === 'inventory' ? { kind: 'inventory', title: title.trim() || null } : { project_id: projectId })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },

    // patch: any of { active, show_client, show_location, show_dates, title }.
    async updateShare(token, patch, session) {
      if (!isEnabled() || !session) throw new Error('Sign in to change sharing.');
      const allowed = {};
      ['active', 'show_client', 'show_location', 'show_dates'].forEach(k => { if (k in patch) allowed[k] = !!patch[k]; });
      if ('title' in patch) allowed.title = String(patch.title || '').trim() || null;
      const sb = makeClient(session);
      const { data, error } = await sb
        .from('shared_lists')
        .update(allowed)
        .eq('token', token)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },

  };
})();
