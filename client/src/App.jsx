import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import { FileText, Plus, Search, Upload, Share2, MoreHorizontal, Clock3, Users, ChevronDown, Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, Heading1, Heading2, Quote, Check, Cloud, ArrowLeft, X, Link2, FileUp, PanelLeftClose, PanelLeftOpen, Sparkles } from 'lucide-react';

const API = `${import.meta.env.VITE_API_URL || ''}/api`;
const fmtDate = value => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));

export default function App() {
  const [user, setUser] = useState({ id: 'user_jahanzaib', name: 'Jahanzaib Ali', email: 'jahanzaib@example.com', initials: 'JA' });
  const [users, setUsers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [activeDoc, setActiveDoc] = useState(null);
  const [view, setView] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('saved');
  const [shareOpen, setShareOpen] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [toast, setToast] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const fileRef = useRef(null);
  const saveTimer = useRef(null);
  const toastTimer = useRef(null);

  const notify = message => { setToast(message); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 3000); };
  const api = useCallback(async (path, options={}) => {
    const headers = { 'x-user-id': user.id, ...(options.body && !(options.body instanceof FormData) ? { 'content-type': 'application/json' } : {}), ...(options.headers || {}) };
    const response = await fetch(`${API}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  }, [user.id]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try { const [docs, people] = await Promise.all([api('/documents'), api('/users')]); setDocuments(docs); setUsers(people); }
    catch (e) { notify(e.message); }
    finally { setLoading(false); }
  }, [api]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { setActiveId(null); setActiveDoc(null); }, [user.id]);

  const openDocument = async id => {
    try { const doc = await api(`/documents/${id}`); setActiveDoc(doc); setActiveId(id); setSaving('saved'); }
    catch (e) { notify(e.message); }
  };
  const createDocument = async () => {
    try { const doc = await api('/documents', { method: 'POST', body: JSON.stringify({ title: 'Untitled document' }) }); await refresh(); setActiveDoc(doc); setActiveId(doc.id); }
    catch (e) { notify(e.message); }
  };
  const uploadFile = async event => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    const body = new FormData(); body.append('file', file);
    try { const doc = await api('/import', { method: 'POST', body }); await refresh(); setActiveDoc(doc); setActiveId(doc.id); notify('File imported successfully'); }
    catch (e) { notify(e.message); }
  };

  const saveDoc = useCallback(async patch => {
    if (!activeId) return;
    setSaving('saving');
    try {
      const updated = await api(`/documents/${activeId}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setActiveDoc(current => current?.id === updated.id ? { ...current, ...updated } : current);
      setDocuments(current => current.map(d => d.id === updated.id ? { ...d, ...updated } : d));
      setSaving('saved');
    } catch (e) { setSaving('error'); notify(e.message); }
  }, [activeId, api]);
  const scheduleSave = useCallback(patch => { clearTimeout(saveTimer.current); setSaving('saving'); saveTimer.current = setTimeout(() => saveDoc(patch), 650); }, [saveDoc]);
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const editor = useEditor({ extensions: [StarterKit, Underline, Placeholder.configure({ placeholder: 'Start writing something wonderful…' })], content: activeDoc?.content || '', editable: !!activeDoc, onUpdate: ({ editor }) => scheduleSave({ content: editor.getHTML() }) }, [activeId]);
  useEffect(() => { if (editor && activeDoc && editor.getHTML() !== activeDoc.content) editor.commands.setContent(activeDoc.content || '<p></p>', false); }, [activeId, activeDoc?.id]);

  const rename = async () => {
    const next = window.prompt('Rename document', activeDoc?.title || '');
    if (next === null) return;
    try { const updated = await api(`/documents/${activeId}`, { method: 'PATCH', body: JSON.stringify({ title: next }) }); setActiveDoc(updated); setDocuments(docs => docs.map(d => d.id === updated.id ? { ...d, ...updated } : d)); notify('Document renamed'); }
    catch (e) { notify(e.message); }
  };
  const share = async event => {
    event.preventDefault();
    try { const updated = await api(`/documents/${activeId}/share`, { method: 'POST', body: JSON.stringify({ email: shareEmail }) }); setActiveDoc(updated); await refresh(); setShareEmail(''); setShareOpen(false); notify('Document shared successfully'); }
    catch (e) { notify(e.message); }
  };
  const removeShare = async userId => {
    try { const updated = await api(`/documents/${activeId}/share/${userId}`, { method: 'DELETE' }); setActiveDoc(updated); await refresh(); notify('Access removed'); }
    catch (e) { notify(e.message); }
  };

  const filtered = useMemo(() => documents.filter(doc => {
    const matchesView = view === 'all' || (view === 'owned' && doc.access === 'owned') || (view === 'shared' && doc.access === 'shared');
    return matchesView && doc.title.toLowerCase().includes(query.toLowerCase());
  }), [documents, view, query]);
  const ownedCount = documents.filter(d => d.access === 'owned').length;
  const sharedCount = documents.filter(d => d.access === 'shared').length;
  const isOwner = activeDoc?.ownerId === user.id;

  const toolbarButton = (label, icon, action, active=false) => <button className={`tool-btn ${active ? 'is-active' : ''}`} title={label} aria-label={label} onClick={action}>{icon}</button>;

  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? '' : 'sidebar-hidden'}`}>
      <div className="brand"><div className="brand-mark"><FileText size={19}/></div><span>draftly</span><span className="brand-beta">BETA</span></div>
      <button className="workspace-switch"><div className="workspace-avatar">W</div><span><b>Workspace</b><small>Personal space</small></span><ChevronDown size={15}/></button>
      <button className="new-doc-btn" onClick={createDocument}><Plus size={17}/> New document <span>⌘ N</span></button>
      <div className="nav-label">WORKSPACE</div>
      <nav className="side-nav">
        <button className={view==='all'?'selected':''} onClick={()=>{setView('all');setActiveId(null);setActiveDoc(null)}}><FileText size={17}/> All documents <span>{documents.length}</span></button>
        <button className={view==='owned'?'selected':''} onClick={()=>{setView('owned');setActiveId(null);setActiveDoc(null)}}><FileText size={17}/> My documents <span>{ownedCount}</span></button>
        <button className={view==='shared'?'selected':''} onClick={()=>{setView('shared');setActiveId(null);setActiveDoc(null)}}><Users size={17}/> Shared with me <span>{sharedCount}</span></button>
      </nav>
      <div className="sidebar-bottom">
        <div className="storage-card"><div className="storage-icon"><Sparkles size={16}/></div><div><b>A little space to think.</b><small>Your ideas, all in one place.</small></div></div>
        <div className="profile-area"><div className="avatar">{user.initials}</div><div className="profile-info"><b>{user.name}</b><small>{user.email}</small></div><div className="user-menu-wrap"><button className="icon-plain" onClick={()=>setMenuOpen(v=>!v)} aria-label="Switch demo user"><MoreHorizontal size={19}/></button>{menuOpen&&<div className="user-menu"><div className="menu-heading">Switch demo account</div>{users.map(person=><button key={person.id} onClick={()=>{setUser(person);setMenuOpen(false);setView('all')}}><span className="avatar small">{person.initials}</span><span>{person.name}<small>{person.email}</small></span>{person.id===user.id&&<Check size={15}/>}</button>)}</div>}</div></div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><button className="icon-plain" onClick={()=>setSidebarOpen(v=>!v)} aria-label="Toggle sidebar">{sidebarOpen?<PanelLeftClose size={18}/>:<PanelLeftOpen size={18}/>}</button><span className="crumb-muted">Workspace</span><span className="crumb-slash">/</span><span>{activeDoc?.title || (view==='shared'?'Shared with me':view==='owned'?'My documents':'All documents')}</span></div><div className="topbar-right"><div className="save-indicator"><span className={`save-dot ${saving}`}></span>{saving==='saving'?'Saving…':saving==='error'?'Save failed':'All changes saved'}</div><div className="avatar top-avatar">{user.initials}</div></div></header>
      {activeDoc ? <section className="editor-page">
        <div className="editor-heading"><div className="editor-title-wrap"><button className="back-btn" onClick={()=>{setActiveDoc(null);setActiveId(null)}}><ArrowLeft size={17}/></button><div><div className="doc-kicker">DOCUMENT</div><button className="doc-title-button" onClick={isOwner?rename:undefined} title={isOwner?'Click to rename':'Shared document'}>{activeDoc.title}{isOwner&&<span className="edit-hint">Edit</span>}</button></div></div><div className="editor-actions">{activeDoc.sharedUsers?.length>0&&<div className="shared-avatars">{activeDoc.sharedUsers.map(p=><span key={p.id} title={p.name} className="avatar mini">{p.initials}</span>)}</div>}{isOwner&&<button className="share-btn" onClick={()=>setShareOpen(true)}><Share2 size={15}/> Share</button>}</div></div>
        <div className="editor-meta"><span><Clock3 size={13}/> Last edited {fmtDate(activeDoc.updatedAt)}</span><span className="meta-divider">·</span><span>{isOwner?'Owned by you':`Shared by ${activeDoc.owner?.name || 'a teammate'}`}</span></div>
        <div className="paper-wrap"><div className="format-toolbar">
          {toolbarButton('Bold',<Bold size={16}/>,()=>editor?.chain().focus().toggleBold().run(),editor?.isActive('bold'))}
          {toolbarButton('Italic',<Italic size={16}/>,()=>editor?.chain().focus().toggleItalic().run(),editor?.isActive('italic'))}
          {toolbarButton('Underline',<UnderlineIcon size={16}/>,()=>editor?.chain().focus().toggleUnderline().run(),editor?.isActive('underline'))}
          <span className="toolbar-separator"/>
          {toolbarButton('Heading 1',<Heading1 size={17}/>,()=>editor?.chain().focus().toggleHeading({level:1}).run(),editor?.isActive('heading',{level:1}))}
          {toolbarButton('Heading 2',<Heading2 size={17}/>,()=>editor?.chain().focus().toggleHeading({level:2}).run(),editor?.isActive('heading',{level:2}))}
          <span className="toolbar-separator"/>
          {toolbarButton('Bulleted list',<List size={17}/>,()=>editor?.chain().focus().toggleBulletList().run(),editor?.isActive('bulletList'))}
          {toolbarButton('Numbered list',<ListOrdered size={17}/>,()=>editor?.chain().focus().toggleOrderedList().run(),editor?.isActive('orderedList'))}
          {toolbarButton('Quote',<Quote size={16}/>,()=>editor?.chain().focus().toggleBlockquote().run(),editor?.isActive('blockquote'))}
          <div className="toolbar-spacer"/><span className="format-hint">Formatting</span>
        </div><div className="paper"><EditorContent editor={editor}/></div></div>
        <div className="editor-footer"><span><Cloud size={14}/> {saving==='saved'?'Saved to workspace':'Syncing changes'}</span><span>Draftly editor</span></div>
      </section> : <section className="dashboard-page">
        <div className="welcome-row"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>{view==='shared'?'Shared with you':view==='owned'?'Your documents':'Good things start with a draft.'}</h1><p>{view==='shared'?'Documents teammates have shared with you.':view==='owned'?'Everything you have created, in one place.':'A calm place to collect thoughts, plans, and work in progress.'}</p></div><button className="primary-btn" onClick={createDocument}><Plus size={17}/> New document</button></div>
        <div className="quick-actions"><button onClick={createDocument}><div className="quick-icon purple"><FileText size={19}/></div><span><b>Blank document</b><small>Start with a clean page</small></span><Plus size={16}/></button><button onClick={()=>fileRef.current?.click()}><div className="quick-icon peach"><FileUp size={19}/></div><span><b>Import a file</b><small>Bring in a .txt or .md file</small></span><Upload size={16}/></button></div>
        <div className="documents-header"><div><h2>{view==='shared'?'Shared documents':view==='owned'?'My documents':'Recent documents'}</h2><span>{filtered.length} {filtered.length===1?'document':'documents'}</span></div><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search documents"/><kbd>⌘ K</kbd></div></div>
        {loading?<div className="empty-state"><div className="loader"/><p>Loading your workspace…</p></div>:filtered.length===0?<div className="empty-state"><div className="empty-icon"><FileText size={24}/></div><h3>{query?'No matching documents':'Nothing here just yet'}</h3><p>{query?'Try another search term.':'Create a document or import a file to get started.'}</p><button className="text-action" onClick={query?()=>setQuery(''):createDocument}>{query?'Clear search':'Create your first document'} <span>→</span></button></div>:<div className="document-list">{filtered.map(doc=><button className="document-row" key={doc.id} onClick={()=>openDocument(doc.id)}><div className="doc-icon"><FileText size={19}/></div><div className="document-main"><b>{doc.title}</b><small>{doc.access==='owned'?'You own this document':`Shared by ${doc.owner?.name || 'a teammate'}`}</small></div><div className="doc-shared-indicator">{doc.sharedUsers?.length>0&&<><Users size={14}/><span>{doc.sharedUsers.length}</span></>}</div><div className="doc-updated">{fmtDate(doc.updatedAt)}</div><MoreHorizontal className="row-more" size={18}/></button>)}</div>}
        <div className="dashboard-footnote"><span><Sparkles size={14}/> Made for the work that matters.</span><span>Draftly · Simple by design</span></div>
      </section>}
    </main>
    <input ref={fileRef} type="file" accept=".txt,.md,text/plain,text/markdown" hidden onChange={uploadFile}/>
    {shareOpen&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShareOpen(false)}}><div className="share-modal"><div className="modal-head"><div><div className="modal-icon"><Share2 size={18}/></div><h2>Share document</h2><p>Invite a teammate to view and edit this document.</p></div><button className="icon-plain" onClick={()=>setShareOpen(false)}><X size={19}/></button></div><form onSubmit={share}><label htmlFor="share-email">Add people</label><div className="invite-field"><input id="share-email" type="email" required placeholder="name@example.com" value={shareEmail} onChange={e=>setShareEmail(e.target.value)}/><button type="submit" className="primary-btn">Share</button></div><div className="demo-hint">Demo users: sara@example.com · ahmed@example.com</div></form><div className="access-section"><b>People with access</b><div className="person-row"><div className="avatar">{activeDoc.owner?.initials||'JA'}</div><div className="person-info"><b>{activeDoc.owner?.name||'Document owner'}</b><small>{activeDoc.owner?.email||'Owner'}</small></div><span className="role-pill">Owner</span></div>{activeDoc.sharedUsers?.map(person=><div className="person-row" key={person.id}><div className="avatar">{person.initials}</div><div className="person-info"><b>{person.name}</b><small>{person.email}</small></div><span className="role-pill">Editor</span><button className="remove-access" onClick={()=>removeShare(person.id)} title="Remove access"><X size={15}/></button></div>)}</div><div className="modal-note"><Link2 size={14}/> Anyone with a listed demo account can access shared documents.</div></div></div>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}
