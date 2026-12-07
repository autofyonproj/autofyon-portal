'use client';

import { useCallback, useEffect, useState } from 'react';
import { uploadImageToServer } from '@/lib/image-upload';

interface Post {
  id: string;
  slug: string;
  title: string;
  title_ar: string | null;
  excerpt: string | null;
  excerpt_ar: string | null;
  content: string;
  content_ar: string;
  featured_image_url: string | null;
  featured_image_alt: string | null;
  featured_image_alt_ar: string | null;
  image_credit: string | null;
  image_license: string | null;
  source_name: string | null;
  source_name_ar: string | null;
  source_url: string | null;
  source_published_at: string | null;
  verified_at: string | null;
  key_takeaways: string;
  key_takeaways_ar: string;
  carousel_order: number;
  author_name: string;
  category: string | null;
  category_ar: string | null;
  status: 'draft' | 'published' | 'scheduled';
  published_at: string | null;
  seo_title: string | null;
  seo_title_ar: string | null;
  seo_description: string | null;
  seo_description_ar: string | null;
  meta_keywords: string | null;
  tags: string[];
  business_target_ids: string[];
  featured_in_home_carousel: number;
  article_detail_url: string | null;
  article_detail_url_ar: string | null;
}

interface BusinessTarget {
  id: string;
  slug: string;
  name: string;
  name_ar: string | null;
  type_id: string;
  parent_name: string | null;
  parent_name_ar: string | null;
}

type PostForm = Omit<Post, 'id' | 'tags' | 'status' | 'published_at' | 'business_target_ids' | 'featured_in_home_carousel'> & {
  tags: string;
  status: Post['status'];
  published_at: string;
  business_target_ids: string[];
  featured_in_home_carousel: boolean;
};

const EMPTY: PostForm = {
  slug: '', title: '', title_ar: '', excerpt: '', excerpt_ar: '',
  content: '', content_ar: '', featured_image_url: '',
  featured_image_alt: '', featured_image_alt_ar: '', image_credit: '', image_license: '',
  source_name: '', source_name_ar: '', source_url: '', source_published_at: '', verified_at: '',
  key_takeaways: '', key_takeaways_ar: '', carousel_order: 0, author_name: '',
  category: '', category_ar: '', status: 'draft', published_at: '',
  seo_title: '', seo_title_ar: '', seo_description: '', seo_description_ar: '',
  meta_keywords: '', tags: '', business_target_ids: [], featured_in_home_carousel: false,
  article_detail_url: '', article_detail_url_ar: '',
};

const WIDGETS = [
  ['carousel', 'Featured post carousel'],
  ['search', 'Search'],
  ['recent', 'Recent posts'],
  ['categories', 'Categories'],
  ['tags', 'Tag cloud'],
] as const;

function dateTimeInput(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf())) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function dateTimeIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) ? date.toISOString() : null;
}

export default function GlobalBlogStudio() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [businessTargets, setBusinessTargets] = useState<BusinessTarget[]>([]);
  const [widgets, setWidgets] = useState<string[]>(['search', 'recent', 'categories', 'tags']);
  const [form, setForm] = useState<PostForm>(EMPTY);
  const [targetSearch, setTargetSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverFolder, setCoverFolder] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleCoverUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    setUploadingCover(true);
    setError('');
    try {
      const uploaded = await uploadImageToServer(file, { scope: 'blog' });
      setCoverFolder(uploaded.folder);
      setForm((current) => ({ ...current, featured_image_url: uploaded.url }));
      setMessage(`Uploaded cover/background image to server folder: ${uploaded.folder}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Image upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/blog/global', { cache: 'no-store' });
      const data = await res.json() as { posts?: Post[]; widgets?: string[]; businessTargets?: BusinessTarget[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not load blog data.');
      setPosts(Array.isArray(data.posts) ? data.posts : []);
      setBusinessTargets(Array.isArray(data.businessTargets) ? data.businessTargets : []);
      setWidgets(Array.isArray(data.widgets) ? data.widgets : ['carousel', 'search', 'recent', 'categories', 'tags']);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load blog data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const res = await fetch('/api/admin/blog/global', { cache: 'no-store' });
        const data = await res.json() as { posts?: Post[]; widgets?: string[]; businessTargets?: BusinessTarget[]; error?: string };
        if (!res.ok) throw new Error(data.error || 'Could not load blog data.');
        if (active) {
          setPosts(Array.isArray(data.posts) ? data.posts : []);
          setBusinessTargets(Array.isArray(data.businessTargets) ? data.businessTargets : []);
          setWidgets(Array.isArray(data.widgets) ? data.widgets : ['carousel', 'search', 'recent', 'categories', 'tags']);
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not load blog data.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitial();
    return () => { active = false; };
  }, []);

  const startEdit = (post: Post) => {
    setEditingId(post.id);
    setError('');
    setForm({
      slug: post.slug,
      title: post.title,
      title_ar: post.title_ar ?? '',
      excerpt: post.excerpt ?? '',
      excerpt_ar: post.excerpt_ar ?? '',
      content: post.content,
      content_ar: post.content_ar,
      featured_image_url: post.featured_image_url ?? '',
      featured_image_alt: post.featured_image_alt ?? '',
      featured_image_alt_ar: post.featured_image_alt_ar ?? '',
      image_credit: post.image_credit ?? '',
      image_license: post.image_license ?? '',
      source_name: post.source_name ?? '',
      source_name_ar: post.source_name_ar ?? '',
      source_url: post.source_url ?? '',
      source_published_at: dateTimeInput(post.source_published_at),
      verified_at: dateTimeInput(post.verified_at),
      key_takeaways: post.key_takeaways ?? '',
      key_takeaways_ar: post.key_takeaways_ar ?? '',
      carousel_order: post.carousel_order ?? 0,
      author_name: post.author_name,
      category: post.category ?? '',
      category_ar: post.category_ar ?? '',
      status: post.status,
      published_at: dateTimeInput(post.published_at),
      seo_title: post.seo_title ?? '',
      seo_title_ar: post.seo_title_ar ?? '',
      seo_description: post.seo_description ?? '',
      seo_description_ar: post.seo_description_ar ?? '',
      meta_keywords: post.meta_keywords ?? '',
      tags: post.tags.join(', '),
      business_target_ids: post.business_target_ids ?? [],
      featured_in_home_carousel: post.featured_in_home_carousel === 1,
      article_detail_url: post.article_detail_url ?? '',
      article_detail_url_ar: post.article_detail_url_ar ?? '',
    });
  };

  const update = (
    key: Exclude<keyof PostForm, 'business_target_ids' | 'featured_in_home_carousel'>,
    value: string,
  ) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        ...form,
        published_at: dateTimeIso(form.published_at),
        source_published_at: dateTimeIso(form.source_published_at ?? ''),
        verified_at: dateTimeIso(form.verified_at ?? ''),
        ...(editingId ? { id: editingId } : {}),
      };
      const res = await fetch('/api/admin/blog/global', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save this post.');
      setForm(EMPTY);
      setEditingId(null);
      setMessage('Post saved.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save this post.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this post permanently?')) return;
    setError('');
    try {
      const res = await fetch('/api/admin/blog/global', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not delete this post.');
      setPosts((current) => current.filter((post) => post.id !== id));
      if (editingId === id) { setEditingId(null); setForm(EMPTY); }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete this post.');
    }
  };

  const saveWidgets = async (next: string[]) => {
    setWidgets(next);
    setError('');
    try {
      const res = await fetch('/api/admin/blog/global/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgets: next }),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save sidebar settings.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save sidebar settings.');
      await load();
    }
  };

  const moveWidget = (id: string, delta: number) => {
    const list = Array.isArray(widgets) ? widgets : [];
    const from = list.indexOf(id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= list.length) return;
    const next = [...list];
    [next[from], next[to]] = [next[to], next[from]];
    void saveWidgets(next);
  };

  const toggleBusinessTarget = (id: string, checked: boolean) => {
    setForm((current) => ({
      ...current,
      business_target_ids: checked
        ? [...new Set([...current.business_target_ids, id])]
        : current.business_target_ids.filter((targetId) => targetId !== id),
    }));
  };

  const filteredTargets = businessTargets
    .filter((target) => {
      const parent = `${target.parent_name ?? ''} ${target.parent_name_ar ?? ''}`;
      const label = `${target.name} ${target.name_ar ?? ''} ${parent}`.toLowerCase();
      return label.includes(targetSearch.trim().toLowerCase());
    })
    .slice(0, 100);

  const insertMarkdown = (key: 'content' | 'content_ar', before: string, after = '') => {
    const textarea = document.querySelector<HTMLTextAreaElement>(`[data-blog-field="${key}"]`);
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = form[key].slice(start, end) || 'text';
    const next = `${form[key].slice(0, start)}${before}${selected}${after}${form[key].slice(end)}`;
    update(key, next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  return (
    <div className="space-y-6" dir="ltr">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Platform blog</h1>
          <p className="text-sm opacity-65">Global editorial posts, separate from each business’s section blogs.</p>
        </div>
        <a className="rounded border px-3 py-2 text-sm" href="/blog" target="_blank" rel="noreferrer">View public blog ↗</a>
      </header>

      {error ? <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
      {message ? <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">{message}</p> : null}

      <section className="rounded-xl border p-4">
        <h2 className="mb-3 font-bold">Sidebar widgets</h2>
        <div className="flex flex-wrap gap-4">
          {WIDGETS.map(([id, label]) => {
            const list = Array.isArray(widgets) ? widgets : [];
            const isIncluded = list.includes(id);
            return (
              <div key={id} className="flex items-center gap-2 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isIncluded}
                    onChange={(e) => void saveWidgets(e.target.checked
                      ? [...list, id]
                      : list.filter((widget) => widget !== id))}
                  />
                  {label}
                </label>
                {isIncluded && id !== 'carousel' ? (
                  <span className="flex gap-1">
                    <button type="button" aria-label={`Move ${label} up`} className="rounded border px-1" onClick={() => moveWidget(id, -1)}>↑</button>
                    <button type="button" aria-label={`Move ${label} down`} className="rounded border px-1" onClick={() => moveWidget(id, 1)}>↓</button>
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs opacity-60">Use the arrows to change sidebar widget order. The featured carousel appears above the posts.</p>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <section className="space-y-3 rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Posts ({posts.length})</h2>
            <button type="button" className="rounded bg-black px-3 py-2 text-sm font-bold text-white" onClick={() => { setEditingId(null); setForm(EMPTY); setError(''); }}>
              New post
            </button>
          </div>
          {loading ? <p className="text-sm opacity-60">Loading…</p> : null}
          {!loading && posts.length === 0 ? <p className="text-sm opacity-60">No global posts yet.</p> : null}
          {posts.map((post) => (
            <article key={post.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{post.title || post.title_ar}</p>
                <p className="text-xs opacity-60">{post.status} · {post.category || 'Uncategorized'} · {post.business_target_ids?.length ?? 0} related pages{post.featured_in_home_carousel ? ` · homepage carousel${post.carousel_order ? ` · priority ${post.carousel_order}` : ' · automatic'}` : ''} · /blog/{post.slug}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="rounded border px-2 py-1 text-xs" onClick={() => startEdit(post)}>Edit</button>
                <button type="button" className="rounded border border-red-300 px-2 py-1 text-xs text-red-700" onClick={() => void remove(post.id)}>Delete</button>
              </div>
            </article>
          ))}
        </section>

        <section className="space-y-4 rounded-xl border p-4">
          <h2 className="font-bold">{editingId ? 'Edit post' : 'Create post'}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title (English)" value={form.title} onChange={(v) => update('title', v)} />
            <Field label="Title (Arabic)" dir="rtl" value={form.title_ar ?? ''} onChange={(v) => update('title_ar', v)} />
            <Field label="URL slug" value={form.slug} onChange={(v) => update('slug', v)} />
            <Field label="Author name" value={form.author_name} onChange={(v) => update('author_name', v)} />
            <Field label="Category (English)" value={form.category ?? ''} onChange={(v) => update('category', v)} />
            <Field label="Category (Arabic)" dir="rtl" value={form.category_ar ?? ''} onChange={(v) => update('category_ar', v)} />
            <Field label="Tags (comma-separated)" value={form.tags} onChange={(v) => update('tags', v)} />
            <div className="space-y-1.5">
              <Field label="Featured / Background image URL (HTTPS or server path)" value={form.featured_image_url ?? ''} onChange={(v) => update('featured_image_url', v)} />
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-black/5">
                  {uploadingCover ? 'Uploading...' : '📁 Upload background from device'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingCover}
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleCoverUpload(file);
                      event.target.value = '';
                    }}
                  />
                </label>
                {coverFolder ? <span className="text-[11px] font-mono text-emerald-700">{coverFolder}</span> : null}
                {form.featured_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.featured_image_url} alt="" className="h-8 w-14 rounded object-cover border" />
                ) : null}
              </div>
            </div>
            <p className="sm:col-span-2 text-xs opacity-60">Upload from your device (auto-organized under blog/YYYY-MM on server) or enter an authorized URL. Leave blank to use AutoFyon’s illustrated Egypt-market background on the homepage carousel.</p>
          </div>
          <fieldset className="space-y-3 rounded-xl border p-4">
            <legend className="px-1 text-sm font-bold">Editorial, sources & carousel</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Source / publisher (English)" value={form.source_name ?? ''} onChange={(v) => update('source_name', v)} />
              <Field label="Source / publisher (Arabic)" dir="rtl" value={form.source_name_ar ?? ''} onChange={(v) => update('source_name_ar', v)} />
              <Field label="Original source URL (HTTPS)" value={form.source_url ?? ''} onChange={(v) => update('source_url', v)} />
              <DateTimeField label="Source publication date" value={form.source_published_at ?? ''} onChange={(v) => update('source_published_at', v)} />
              <DateTimeField label="Last fact-check / verification" value={form.verified_at ?? ''} onChange={(v) => update('verified_at', v)} />
              <NumberField
                label="Carousel priority (0 = automatic)"
                value={form.carousel_order}
                onChange={(value) => setForm((current) => ({ ...current, carousel_order: value }))}
              />
              <Field label="Image alt text (English)" value={form.featured_image_alt ?? ''} onChange={(v) => update('featured_image_alt', v)} />
              <Field label="Image alt text (Arabic)" dir="rtl" value={form.featured_image_alt_ar ?? ''} onChange={(v) => update('featured_image_alt_ar', v)} />
              <Field label="Image credit / owner" value={form.image_credit ?? ''} onChange={(v) => update('image_credit', v)} />
              <Field label="Image license / permission" value={form.image_license ?? ''} onChange={(v) => update('image_license', v)} />
            </div>
            <p className="text-xs opacity-60">Only use images AutoFyon owns or is authorized to publish. Source links open the original publisher; external articles are not embedded.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextAreaField label="Key takeaways (English, one per line)" value={form.key_takeaways} onChange={(v) => update('key_takeaways', v)} />
              <TextAreaField label="Key takeaways (Arabic, one per line)" dir="rtl" value={form.key_takeaways_ar} onChange={(v) => update('key_takeaways_ar', v)} />
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Excerpt (English)" value={form.excerpt ?? ''} onChange={(v) => update('excerpt', v)} />
            <Field label="Excerpt (Arabic)" dir="rtl" value={form.excerpt_ar ?? ''} onChange={(v) => update('excerpt_ar', v)} />
          </div>
          <fieldset className="rounded border p-3">
            <legend className="px-1 text-sm font-bold">Distribute to vehicle / dealer pages</legend>
            <p className="mb-3 text-xs opacity-60">The original article stays in the newsroom and appears on selected published brand, model, trim, or dealer pages. Select up to 50 pages.</p>
            <Field label="Search vehicle and dealer pages" value={targetSearch} onChange={setTargetSearch} />
            <div className="mt-3 max-h-56 space-y-1 overflow-y-auto rounded border p-2">
              {filteredTargets.map((target) => {
                const parent = target.parent_name_ar || target.parent_name;
                const name = target.name_ar || target.name;
                const typeLabel = target.type_id === 'vehicle_trim' ? 'Trim'
                  : target.type_id === 'vehicle_model' ? 'Model'
                    : target.type_id === 'vehicle_brand' ? 'Brand' : 'Dealer';
                return (
                  <label key={target.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-black/5">
                    <input
                      type="checkbox"
                      checked={form.business_target_ids.includes(target.id)}
                      onChange={(event) => toggleBusinessTarget(target.id, event.target.checked)}
                    />
                    <span>{typeLabel} · {parent ? `${parent} / ` : ''}{name}</span>
                  </label>
                );
              })}
              {!filteredTargets.length ? <p className="p-2 text-sm opacity-60">No published vehicle or dealer pages match.</p> : null}
              {filteredTargets.length === 100 ? <p className="p-2 text-xs opacity-60">Showing the first 100 matches. Refine your search.</p> : null}
            </div>
            <p className="mt-2 text-xs opacity-60">{form.business_target_ids.length} selected</p>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full article location (English path)" value={form.article_detail_url ?? ''} onChange={(v) => update('article_detail_url', v)} />
            <Field label="Full article location (Arabic path)" dir="rtl" value={form.article_detail_url_ar ?? ''} onChange={(v) => update('article_detail_url_ar', v)} />
          </div>
          <p className="-mt-2 text-xs opacity-60">Leave blank to link to this article’s newsroom page. Custom locations must be paths on this site, such as a vehicle or dealer article page.</p>
          <label className="flex items-center gap-2 rounded border p-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={form.featured_in_home_carousel}
              onChange={(event) => setForm((current) => ({ ...current, featured_in_home_carousel: event.target.checked }))}
            />
            Feature this published article in the homepage cinematic carousel
          </label>
          <MarkdownField label="Content (English)" value={form.content} field="content" onChange={(v) => update('content', v)} onFormat={(before, after) => insertMarkdown('content', before, after)} />
          <MarkdownField label="Content (Arabic)" value={form.content_ar} field="content_ar" dir="rtl" onChange={(v) => update('content_ar', v)} onFormat={(before, after) => insertMarkdown('content_ar', before, after)} />
          <details className="rounded border p-3">
            <summary className="cursor-pointer text-sm font-semibold">SEO metadata</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="SEO title (English)" value={form.seo_title ?? ''} onChange={(v) => update('seo_title', v)} />
              <Field label="SEO title (Arabic)" dir="rtl" value={form.seo_title_ar ?? ''} onChange={(v) => update('seo_title_ar', v)} />
              <Field label="SEO description (English)" value={form.seo_description ?? ''} onChange={(v) => update('seo_description', v)} />
              <Field label="SEO description (Arabic)" dir="rtl" value={form.seo_description_ar ?? ''} onChange={(v) => update('seo_description_ar', v)} />
              <Field label="Keywords" value={form.meta_keywords ?? ''} onChange={(v) => update('meta_keywords', v)} />
            </div>
          </details>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-xs font-semibold">
              Status
              <select className="rounded border px-2 py-2" value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-semibold">
              Publish time
              <input type="datetime-local" className="rounded border px-2 py-2" value={form.published_at} onChange={(e) => update('published_at', e.target.value)} />
            </label>
            <button type="button" disabled={saving} className="ms-auto rounded bg-black px-4 py-2 text-sm font-bold text-white disabled:opacity-50" onClick={() => void save()}>
              {saving ? 'Saving…' : 'Save post'}
            </button>
          </div>
          <p className="text-xs opacity-60">Content uses safe Markdown. Raw HTML is not accepted. Scheduled posts become public at their publish time.</p>
        </section>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange, dir,
}: { label: string; value: string; onChange: (value: string) => void; dir?: 'rtl' }) {
  return (
    <label className="grid min-w-0 gap-1 text-xs font-semibold">
      {label}
      <input dir={dir} className="min-w-0 rounded border px-3 py-2 text-sm font-normal" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function DateTimeField({
  label, value, onChange,
}: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid min-w-0 gap-1 text-xs font-semibold">
      {label}
      <input type="datetime-local" className="min-w-0 rounded border px-3 py-2 text-sm font-normal" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function NumberField({
  label, value, onChange,
}: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="grid min-w-0 gap-1 text-xs font-semibold">
      {label}
      <input type="number" min={0} max={1000} className="min-w-0 rounded border px-3 py-2 text-sm font-normal" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function TextAreaField({
  label, value, onChange, dir,
}: { label: string; value: string; onChange: (value: string) => void; dir?: 'rtl' }) {
  return (
    <label className="grid gap-1 text-xs font-semibold">
      {label}
      <textarea dir={dir} rows={4} className="rounded border px-3 py-2 text-sm font-normal" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function MarkdownField({
  label, value, field, onChange, onFormat, dir,
}: {
  label: string; value: string; field: 'content' | 'content_ar';
  onChange: (value: string) => void; onFormat: (before: string, after: string) => void; dir?: 'rtl';
}) {
  return (
    <label className="grid gap-1 text-xs font-semibold">
      {label}
      <div className="flex gap-1">
        {[
          ['**', '**', 'Bold'],
          ['*', '*', 'Italic'],
          ['## ', '', 'Heading'],
          ['> ', '', 'Quote'],
          ['- ', '', 'List item'],
        ].map(([before, after, title]) => (
          <button key={title} type="button" title={title} className="rounded border px-2 py-1 text-xs" onClick={() => onFormat(before, after)}>{title}</button>
        ))}
      </div>
      <textarea
        data-blog-field={field}
        dir={dir}
        rows={8}
        className="rounded border px-3 py-2 font-normal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
