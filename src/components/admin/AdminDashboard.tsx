'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent, type ChangeEvent } from 'react';

import type { ContactInfo, Product, SiteContent } from '@/types/site';

type AdminTab = 'dashboard' | 'products' | 'taxonomy' | 'about' | 'contact' | 'security';
type ProductForm = Omit<Product, 'id'> & { images: string[]; tagsText: string };
type OptionType = 'brands' | 'categories';

const inputClass = 'mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400';
const labelClass = 'block text-sm font-medium text-slate-300';
const adminSections: { id: AdminTab; label: string; description: string }[] = [
  { id: 'dashboard', label: 'Dashboard', description: 'Overview and shortcuts' },
  { id: 'products', label: 'Products', description: 'Catalog and product details' },
  { id: 'taxonomy', label: 'Brands & categories', description: 'Manage product options' },
  { id: 'about', label: 'About Us', description: 'Website content' },
  { id: 'contact', label: 'Business & contact', description: 'Location and contact details' },
  { id: 'security', label: 'Security', description: 'Admin account' },
];
const emptyProduct: ProductForm = {
  title: '',
  brand: '',
  category: '',
  description: '',
  tags: [],
  images: [],
  tagsText: '',
  image: '',
  featured: false,
};

class ResponseError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function responseJson<T>(response: Response): Promise<T> {
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error(`The server returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    const message = typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
      ? result.error
      : `Request failed (${response.status}).`;
    throw new ResponseError(message, response.status);
  }
  return result as T;
}

export default function AdminDashboard() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [currentAdminPassword, setCurrentAdminPassword] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [aboutHtml, setAboutHtml] = useState('');
  const [brandDraft, setBrandDraft] = useState('');
  const [categoryDraft, setCategoryDraft] = useState('');
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProduct);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loginToast, setLoginToast] = useState('');

  useEffect(() => {
    if (!loginToast) return;
    const timeoutId = window.setTimeout(() => setLoginToast(''), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [loginToast]);

  const loadContent = useCallback(async () => {
    const content = await responseJson<SiteContent>(
      await fetch('/api/admin/content', { cache: 'no-store' }),
    );
    setProducts(content.products);
    setBrands(content.brands);
    setCategories(content.categories);
    setAboutHtml(content.aboutHtml);
    setContact(content.contact);
  }, []);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const status = await responseJson<{ authenticated: boolean }>(
          await fetch('/api/admin/auth', { cache: 'no-store' }),
        );
        if (active && status.authenticated) {
          await loadContent();
          if (active) setAuthenticated(true);
        }
      } catch (error) {
        if (active) setErrorMessage(error instanceof Error ? error.message : 'Could not check the admin session.');
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [loadContent]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    setLoginToast('');
    try {
      await responseJson(
        await fetch('/api/admin/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        }),
      );
      await loadContent();
      setAuthenticated(true);
      setPassword('');
      setMessage('Signed in. Your site content is ready to manage.');
    } catch (error) {
      if (error instanceof ResponseError && error.status === 401) {
        setLoginToast('Please enter a valid username or password.');
      } else {
        setErrorMessage(error instanceof Error ? error.message : 'Could not sign in.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setErrorMessage('');
    try {
      await responseJson(
        await fetch('/api/admin/auth', { method: 'DELETE' }),
      );
      setAuthenticated(false);
      setProducts([]);
      setAboutHtml('');
      setContact(null);
      setMessage('Signed out.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not sign out.');
    } finally {
      setBusy(false);
    }
  }

  function startNewProduct() {
    setEditingProductId(null);
    setProductForm(emptyProduct);
    setShowProductForm(true);
    setErrorMessage('');
    setMessage('');
  }

  function closeProductForm() {
    setEditingProductId(null);
    setProductForm(emptyProduct);
    setShowProductForm(false);
  }

  function startEditingProduct(product: Product) {
    const images = product.images?.length ? product.images : [product.image];
    setEditingProductId(product.id);
    setProductForm({ ...product, image: images[0], images, tagsText: product.tags.join(', ') });
    setShowProductForm(true);
    setErrorMessage('');
    setMessage('');
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    const product = {
      title: productForm.title,
      brand: productForm.brand,
      category: productForm.category,
      description: productForm.description,
      tags: productForm.tagsText.split(/[,\n]/).map((tag) => tag.trim()).filter(Boolean),
      image: productForm.images[0] ?? '',
      images: productForm.images,
      featured: productForm.featured,
    };

    try {
      await responseJson(
        await fetch(editingProductId ? `/api/admin/products/${editingProductId}` : '/api/admin/products', {
          method: editingProductId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(product),
        }),
      );
      await loadContent();
      setProductForm(emptyProduct);
      setEditingProductId(null);
      setShowProductForm(false);
      setMessage(editingProductId ? 'Product updated.' : 'Product added.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not save this product.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete "${product.title}" from the catalog?`)) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await responseJson(
        await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' }),
      );
      await loadContent();
      if (editingProductId === product.id) closeProductForm();
      setMessage('Product deleted.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not delete this product.');
    } finally {
      setBusy(false);
    }
  }

  async function manageOption(
    type: OptionType,
    action: 'add' | 'rename' | 'delete',
    value: string,
    newValue?: string,
  ) {
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await responseJson(
        await fetch('/api/admin/options', {
          method: action === 'add' ? 'POST' : action === 'rename' ? 'PUT' : 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, value, ...(newValue ? { newValue } : {}) }),
        }),
      );
      await loadContent();
      if (type === 'brands') setBrandDraft('');
      else setCategoryDraft('');
      setMessage(`${type === 'brands' ? 'Brand' : 'Category'} ${action === 'add' ? 'added' : action === 'rename' ? 'updated' : 'deleted'}.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not update this option.');
    } finally {
      setBusy(false);
    }
  }

  function renameOption(type: OptionType, value: string) {
    const newValue = window.prompt(`Rename ${type === 'brands' ? 'brand' : 'category'}:`, value)?.trim();
    if (!newValue || newValue === value) return;
    void manageOption(type, 'rename', value, newValue);
  }

  function deleteOption(type: OptionType, value: string) {
    if (!window.confirm(`Delete "${value}" from ${type}?`)) return;
    void manageOption(type, 'delete', value);
  }

  function renderOptionManager(type: OptionType, title: string, options: string[], draft: string, setDraft: (value: string) => void) {
    return (
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="font-bold text-white">Manage {title}</h3>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft.trim()) void manageOption(type, 'add', draft);
          }}
        >
          <input
            aria-label={`New ${title.toLowerCase().replace(/s$/, '')}`}
            className={inputClass}
            maxLength={60}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Add ${title.toLowerCase().replace(/s$/, '')}`}
            required
            value={draft}
          />
          <button className="mt-2 shrink-0 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-bold text-slate-950 disabled:opacity-60" disabled={busy} type="submit">
            Add
          </button>
        </form>
        <ul className="mt-3 space-y-2">
          {options.map((option) => (
            <li key={option} className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 px-3 py-2 text-sm">
              <span className="truncate">{option}</span>
              <div className="flex shrink-0 gap-2">
                <button className="text-cyan-300 hover:text-cyan-200 disabled:opacity-60" disabled={busy} onClick={() => renameOption(type, option)} type="button">Edit</button>
                <button className="text-red-300 hover:text-red-200 disabled:opacity-60" disabled={busy} onClick={() => deleteOption(type, option)} type="button">Delete</button>
              </div>
            </li>
          ))}
          {!options.length && <li className="text-sm text-slate-500">No options yet.</li>}
        </ul>
      </section>
    );
  }

  async function uploadImages(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;

    setBusy(true);
    setErrorMessage('');
    setMessage('');
    let uploadedCount = 0;
    try {
      for (const file of files) {
        if (productForm.images.length + uploadedCount >= 10) {
          setErrorMessage('Each product can have up to 10 photos.');
          break;
        }

        const formData = new FormData();
        formData.set('file', file);
        const result = await responseJson<{ image: string }>(
          await fetch('/api/admin/upload', { method: 'POST', body: formData }),
        );
        setProductForm((current) => {
          const images = [...current.images, result.image];
          return { ...current, image: current.image || result.image, images };
        });
        uploadedCount += 1;
      }
      if (uploadedCount) setMessage(`${uploadedCount} photo${uploadedCount === 1 ? '' : 's'} uploaded. Save the product to publish changes.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not upload the selected photos.');
    } finally {
      input.value = '';
      setBusy(false);
    }
  }

  function makePrimaryImage(image: string) {
    setProductForm((current) => ({
      ...current,
      image,
      images: [image, ...current.images.filter((currentImage) => currentImage !== image)],
    }));
  }

  function removeProductImage(image: string) {
    setProductForm((current) => {
      const images = current.images.filter((currentImage) => currentImage !== image);
      return { ...current, image: images[0] ?? '', images };
    });
  }

  async function saveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contact) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      const result = await responseJson<{ contact: ContactInfo }>(
        await fetch('/api/admin/contact', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(contact),
        }),
      );
      setContact(result.contact);
      setMessage('Business and contact details saved.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not save contact details.');
    } finally {
      setBusy(false);
    }
  }

  async function saveAbout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      const result = await responseJson<{ aboutHtml: string }>(
        await fetch('/api/admin/about', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ html: aboutHtml }),
        }),
      );
      setAboutHtml(result.aboutHtml);
      setMessage('About Us content saved.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not save About Us content.');
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setMessage('');
    if (newAdminPassword !== confirmAdminPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }

    setBusy(true);
    try {
      await responseJson(
        await fetch('/api/admin/password', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            currentPassword: currentAdminPassword,
            newPassword: newAdminPassword,
          }),
        }),
      );
      setAuthenticated(false);
      setCurrentAdminPassword('');
      setNewAdminPassword('');
      setConfirmAdminPassword('');
      setMessage('Password changed. Sign in again with your new password.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not change your password.');
    } finally {
      setBusy(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 px-6 text-slate-300">
        Checking admin session…
      </main>
    );
  }

  if (!authenticated) {
    return (
      <>
        {loginToast && (
          <div
            role="alert"
            className="fixed left-1/2 top-5 z-50 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-lg border border-red-500/30 bg-slate-900 px-4 py-3 text-sm text-red-200 shadow-xl"
          >
            {loginToast}
          </div>
        )}
        <main className="grid min-h-screen place-items-center bg-slate-950 px-6 py-12">
          <form onSubmit={handleLogin} className="w-full max-w-md rounded-2xl border border-cyan-500/20 bg-slate-900 p-8 shadow-2xl">
            <Link href="/" className="text-sm font-semibold text-cyan-400 hover:text-cyan-300">← Back to website</Link>
            <p className="mb-2 mt-8 text-sm font-bold uppercase tracking-[0.2em] text-cyan-400">SHREEM Admin</p>
            <h1 className="mb-2 text-3xl font-bold text-white">Sign in</h1>
            <p className="mb-7 text-sm leading-relaxed text-slate-400">Manage the product catalog, About Us content, and showroom details.</p>
            {message && <p role="status" className="mb-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{message}</p>}
            <label className={labelClass}>
              Username
              <input
                autoComplete="username"
                className={inputClass}
                onChange={(event) => setUsername(event.target.value)}
                required
                value={username}
              />
            </label>
            <label className={`${labelClass} mt-5 block`}>
              Password
              <input
                autoComplete="current-password"
                className={inputClass}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>
            {errorMessage && <p role="alert" className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{errorMessage}</p>}
            <button
              className="mt-7 w-full rounded-lg bg-cyan-500 px-4 py-3 font-bold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={busy}
              type="submit"
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </main>
      </>
    );
  }

  const activeSection = adminSections.find((section) => section.id === activeTab) ?? adminSections[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="border-b border-slate-800 bg-slate-900/70 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5 lg:block lg:px-6 lg:py-7">
          <div>
            <p className="text-lg font-black tracking-[0.16em] text-white">SHREEM</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-400">Admin workspace</p>
          </div>
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300 lg:mt-5 lg:inline-flex">
            Signed in
          </span>
        </div>
        <nav className="flex gap-2 overflow-x-auto px-3 pb-4 lg:flex-col lg:px-4" aria-label="Admin sections">
          {adminSections.map((section) => (
            <button
              key={section.id}
              aria-current={activeTab === section.id ? 'page' : undefined}
              className={`flex min-w-max items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors lg:w-full ${activeTab === section.id ? 'bg-cyan-500/10 text-cyan-200 ring-1 ring-inset ring-cyan-400/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
              onClick={() => setActiveTab(section.id)}
              type="button"
            >
              <span>
                <span className="block text-sm font-semibold">{section.label}</span>
                <span className={`mt-0.5 hidden text-xs lg:block ${activeTab === section.id ? 'text-cyan-100/60' : 'text-slate-500'}`}>{section.description}</span>
              </span>
              {section.id === 'products' && (
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">{products.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="hidden border-t border-slate-800 px-5 py-5 lg:block">
          <Link href="/" className="text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300">← View website</Link>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-7xl">
          <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">SHREEM / {activeSection.label}</p>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-white">{activeTab === 'dashboard' ? 'Welcome back' : activeSection.label}</h1>
              <p className="mt-1 text-sm text-slate-400">Manage your website content and catalog from one place.</p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/" className="rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-300 transition-colors hover:border-cyan-400 hover:text-white lg:hidden">
                View site
              </Link>
              <button
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold transition-colors hover:border-red-400/60 hover:text-white disabled:opacity-60"
                disabled={busy}
                onClick={handleLogout}
                type="button"
              >
                Sign out
              </button>
            </div>
          </header>

          {(message || errorMessage) && (
            <div
              aria-live="polite"
              className={`mb-6 rounded-xl border p-3.5 text-sm ${errorMessage ? 'border-red-500/30 bg-red-500/10 text-red-200' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'}`}
            >
              {errorMessage || message}
            </div>
          )}

        {activeTab === 'dashboard' ? (
          <div className="space-y-8">
            <section className="rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-cyan-500/10 via-slate-900/70 to-slate-900/30 p-6 sm:p-8">
              <p className="text-sm font-semibold text-cyan-300">Your website at a glance</p>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">What would you like to manage today?</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Update your catalog, organize product options, or refresh the information customers see on your website.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  className="rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400"
                  onClick={() => {
                    setActiveTab('products');
                    startNewProduct();
                  }}
                  type="button"
                >
                  Add a product
                </button>
                <button
                  className="rounded-lg border border-slate-700 bg-slate-950/30 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400/50"
                  onClick={() => setActiveTab('about')}
                  type="button"
                >
                  Edit About Us
                </button>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Catalog summary">
              {[
                { label: 'Total products', value: products.length, detail: 'In your catalog', color: 'text-white' },
                { label: 'Featured', value: products.filter((product) => product.featured).length, detail: 'Highlighted online', color: 'text-cyan-300' },
                { label: 'Brands', value: brands.length, detail: 'Available options', color: 'text-violet-300' },
                { label: 'Categories', value: categories.length, detail: 'Available options', color: 'text-emerald-300' },
              ].map((stat) => (
                <article key={stat.label} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                  <p className="text-sm font-medium text-slate-400">{stat.label}</p>
                  <p className={`mt-3 text-3xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
                </article>
              ))}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/50">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
                <div>
                  <h2 className="font-bold text-white">Products at a glance</h2>
                  <p className="mt-1 text-xs text-slate-500">Quick access to your products</p>
                </div>
                <button className="text-sm font-semibold text-cyan-300 hover:text-cyan-200" onClick={() => setActiveTab('products')} type="button">
                  View all products →
                </button>
              </div>
              {products.slice(0, 4).map((product) => (
                <div key={product.id} className="flex items-center gap-3 border-b border-slate-800/70 px-5 py-3 last:border-0">
                  <Image alt="" className="h-12 w-14 rounded-lg bg-white object-contain p-1" height={48} src={product.image} unoptimized width={56} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{product.title}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{product.brand} · {product.category}</p>
                  </div>
                  {product.featured && <span className="rounded-full bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300">Featured</span>}
                  <button className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold hover:border-cyan-400 hover:text-white" onClick={() => { setActiveTab('products'); startEditingProduct(product); }} type="button">
                    Edit
                  </button>
                </div>
              ))}
              {!products.length && <p className="px-5 py-8 text-center text-sm text-slate-500">No products in the catalog yet.</p>}
            </section>
          </div>
        ) : activeTab === 'products' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">{showProductForm ? (editingProductId ? 'Edit product' : 'Add a product') : 'Product catalog'}</h2>
                <p className="mt-1 text-sm text-slate-400">
                  {showProductForm ? 'Enter product details and photos, then save to publish.' : `${products.length} product${products.length === 1 ? '' : 's'} in your catalog`}
                </p>
              </div>
              {showProductForm ? (
                <button className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold hover:border-cyan-400 hover:text-white" onClick={closeProductForm} type="button">
                  ← Back to products
                </button>
              ) : (
                <button
                  className="rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400"
                  onClick={startNewProduct}
                  type="button"
                >
                  + Add product
                </button>
              )}
            </div>

            {showProductForm ? (
              <form onSubmit={saveProduct} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-7">
                <div className="grid gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
                  <section className="space-y-5">
                    <div>
                      <h3 className="font-bold text-white">Product information</h3>
                      <p className="mt-1 text-sm text-slate-500">Add the details customers will see in the catalog.</p>
                    </div>
                    <label className={labelClass}>
                      Product name
                      <input className={inputClass} maxLength={120} onChange={(event) => setProductForm({ ...productForm, title: event.target.value })} required value={productForm.title} />
                    </label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className={labelClass}>
                        Brand
                        <select className={inputClass} onChange={(event) => setProductForm({ ...productForm, brand: event.target.value })} required value={productForm.brand}>
                          <option value="">Select a brand</option>
                          {brands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}
                        </select>
                      </label>
                      <label className={labelClass}>
                        Category
                        <select className={inputClass} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })} required value={productForm.category}>
                          <option value="">Select a category</option>
                          {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                        </select>
                      </label>
                    </div>
                    <label className={labelClass}>
                      Description
                      <textarea className={`${inputClass} min-h-32 resize-y`} maxLength={1500} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} required value={productForm.description} />
                    </label>
                    <label className={labelClass}>
                      Tags <span className="font-normal text-slate-500">(separate with commas)</span>
                      <input className={inputClass} onChange={(event) => setProductForm({ ...productForm, tagsText: event.target.value })} value={productForm.tagsText} />
                    </label>
                  </section>

                  <section className="space-y-5">
                    <div>
                      <h3 className="font-bold text-white">Product photos</h3>
                      <p className="mt-1 text-sm text-slate-500">Up to 10 images, 5 MB each. The first image is the main photo.</p>
                    </div>
                    <label className={labelClass}>
                      Upload images
                      <input accept="image/jpeg,image/png,image/webp,image/gif" className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-slate-700 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white`} disabled={busy || productForm.images.length >= 10} multiple onChange={(event) => void uploadImages(event)} type="file" />
                    </label>
                    {productForm.images.length > 0 ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {productForm.images.map((image, index) => (
                          <div key={image} className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
                            <Image alt={`Product photo ${index + 1} preview`} className="h-32 w-full rounded-lg bg-white object-contain p-1" height={128} src={image} unoptimized width={240} />
                            <p className="mt-2 text-xs font-semibold text-slate-300">Photo {index + 1}{index === 0 ? ' · Main photo' : ''}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {index > 0 && (
                                <button aria-label={`Set photo ${index + 1} as main photo`} className="rounded border border-slate-700 px-2 py-1 text-xs hover:border-cyan-400" onClick={() => makePrimaryImage(image)} type="button">
                                  Make main
                                </button>
                              )}
                              <button aria-label={`Remove photo ${index + 1}`} className="rounded border border-red-900 px-2 py-1 text-xs text-red-300 hover:border-red-500" onClick={() => removeProductImage(image)} type="button">
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
                        Upload at least one product photo to continue.
                      </p>
                    )}
                  </section>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-200">
                    <input checked={productForm.featured} className="h-4 w-4 accent-cyan-400" onChange={(event) => setProductForm({ ...productForm, featured: event.target.checked })} type="checkbox" />
                    Feature this product on the website
                  </label>
                  <div className="flex w-full gap-3 sm:w-auto">
                    <button className="flex-1 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold hover:border-slate-500 sm:flex-none" disabled={busy} onClick={closeProductForm} type="button">
                      Cancel
                    </button>
                    <button className="flex-1 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-60 sm:flex-none" disabled={busy || productForm.images.length === 0} type="submit">
                      {busy ? 'Saving…' : editingProductId ? 'Save changes' : 'Add product'}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/50">
                {products.map((product) => (
                  <article key={product.id} className="flex flex-wrap items-center gap-4 border-b border-slate-800/80 p-4 last:border-0 sm:px-5">
                    <Image alt="" className="h-16 w-20 shrink-0 rounded-lg bg-white object-contain p-1" height={64} src={product.image} unoptimized width={80} />
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="truncate font-semibold text-white">{product.title}</p>
                      <p className="mt-1 truncate text-sm text-slate-400">{product.brand} <span className="px-1 text-slate-600">/</span> {product.category}</p>
                      <p className="mt-1 text-xs text-slate-500">{product.tags.length} tags · {product.images?.length ?? 1} photos</p>
                    </div>
                    {product.featured && <span className="rounded-full bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300">Featured</span>}
                    <div className="flex gap-2">
                      <button className="rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold transition-colors hover:border-cyan-400 hover:text-white" onClick={() => startEditingProduct(product)} type="button">
                        Edit
                      </button>
                      <button className="rounded-lg border border-red-900/70 px-3 py-2 text-sm font-semibold text-red-300 transition-colors hover:border-red-500 disabled:opacity-60" disabled={busy} onClick={() => void deleteProduct(product)} type="button">
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
                {!products.length && (
                  <div className="px-6 py-14 text-center">
                    <h3 className="font-semibold text-white">Your catalog is empty</h3>
                    <p className="mt-1 text-sm text-slate-400">Add your first product to get started.</p>
                    <button className="mt-4 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950" onClick={startNewProduct} type="button">Add product</button>
                  </div>
                )}
              </section>
            )}
          </div>
        ) : activeTab === 'taxonomy' ? (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-white">Product options</h2>
              <p className="mt-1 text-sm text-slate-400">Keep the brand and category choices used throughout your catalog organized.</p>
            </div>
            <div className="grid items-start gap-5 xl:grid-cols-2">
              {renderOptionManager('brands', 'Brands', brands, brandDraft, setBrandDraft)}
              {renderOptionManager('categories', 'Categories', categories, categoryDraft, setCategoryDraft)}
            </div>
          </div>
        ) : activeTab === 'about' ? (
          <form onSubmit={saveAbout} className="max-w-4xl space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
            <div>
              <h2 className="text-xl font-bold text-white">About Us content</h2>
              <p className="mt-1 text-sm text-slate-400">
                Edit the section using HTML. Common headings, paragraphs, lists, links, images, tables, and safe inline formatting are supported. Scripts and unsafe attributes are removed when saved.
              </p>
            </div>
            <label className={labelClass}>
              HTML
              <textarea
                className={`${inputClass} min-h-[28rem] resize-y font-mono text-xs leading-relaxed`}
                maxLength={30000}
                onChange={(event) => setAboutHtml(event.target.value)}
                spellCheck={false}
                value={aboutHtml}
              />
            </label>
            <button className="w-full rounded-lg bg-cyan-500 px-4 py-3 font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60" disabled={busy} type="submit">
              {busy ? 'Saving…' : 'Save About Us content'}
            </button>
          </form>
        ) : activeTab === 'contact' ? (
          contact && (
            <form onSubmit={saveContact} className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
                <div>
                  <h2 className="text-xl font-bold text-white">Showroom details</h2>
                  <p className="mt-1 text-sm text-slate-400">These values are used in the contact section and call buttons.</p>
                </div>
                <label className={labelClass}>
                  Address
                  <textarea className={`${inputClass} min-h-28 resize-y`} maxLength={1000} onChange={(event) => setContact({ ...contact, address: event.target.value })} required value={contact.address} />
                </label>
                <label className={labelClass}>
                  Phone number
                  <input className={inputClass} maxLength={32} onChange={(event) => setContact({ ...contact, phone: event.target.value })} required value={contact.phone} />
                </label>
                <label className={labelClass}>
                  WhatsApp number <span className="font-normal text-slate-500">(include country code)</span>
                  <input className={inputClass} maxLength={32} onChange={(event) => setContact({ ...contact, whatsapp: event.target.value })} required value={contact.whatsapp} />
                </label>
                <label className={labelClass}>
                  Email
                  <input className={inputClass} maxLength={254} onChange={(event) => setContact({ ...contact, email: event.target.value })} type="email" value={contact.email} />
                </label>
                <label className={labelClass}>
                  Instagram URL <span className="font-normal text-slate-500">(blank hides the Instagram link)</span>
                  <input className={inputClass} maxLength={1000} onChange={(event) => setContact({ ...contact, instagram: event.target.value })} type="url" value={contact.instagram} />
                </label>
                <label className={labelClass}>
                  Monday-Saturday hours
                  <input className={inputClass} maxLength={120} onChange={(event) => setContact({ ...contact, weekdayHours: event.target.value })} required value={contact.weekdayHours} />
                </label>
                <label className={labelClass}>
                  Sunday hours
                  <input className={inputClass} maxLength={120} onChange={(event) => setContact({ ...contact, sundayHours: event.target.value })} required value={contact.sundayHours} />
                </label>
              </section>
              <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
                <div>
                  <h2 className="text-xl font-bold text-white">Map location</h2>
                  <p className="mt-1 text-sm text-slate-400">Use HTTPS Google Maps URLs. The embed URL should include the map embed view.</p>
                </div>
                <label className={labelClass}>
                  Google Maps embed URL
                  <textarea className={`${inputClass} min-h-32 resize-y`} maxLength={1000} onChange={(event) => setContact({ ...contact, mapEmbedUrl: event.target.value })} required value={contact.mapEmbedUrl} />
                </label>
                <label className={labelClass}>
                  Open in Google Maps URL
                  <textarea className={`${inputClass} min-h-24 resize-y`} maxLength={1000} onChange={(event) => setContact({ ...contact, mapLink: event.target.value })} required value={contact.mapLink} />
                </label>
                <div className="overflow-hidden rounded-lg border border-slate-800">
                  <iframe
                    className="block h-72 w-full bg-slate-950"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src={contact.mapEmbedUrl}
                    title="Current showroom map preview"
                  />
                </div>
                <button className="w-full rounded-lg bg-cyan-500 px-4 py-3 font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60" disabled={busy} type="submit">
                  {busy ? 'Saving…' : 'Save business details'}
                </button>
              </section>
            </form>
          )
        ) : (
          <form onSubmit={changePassword} className="max-w-xl space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
            <div>
              <h2 className="text-xl font-bold text-white">Change admin password</h2>
              <p className="mt-1 text-sm text-slate-400">After changing it, you’ll be signed out and need to sign in again.</p>
            </div>
            <label className={labelClass}>
              Current password
              <input
                autoComplete="current-password"
                className={inputClass}
                onChange={(event) => setCurrentAdminPassword(event.target.value)}
                required
                type="password"
                value={currentAdminPassword}
              />
            </label>
            <label className={labelClass}>
              New password
              <input
                autoComplete="new-password"
                className={inputClass}
                minLength={12}
                onChange={(event) => setNewAdminPassword(event.target.value)}
                required
                type="password"
                value={newAdminPassword}
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">Use at least 12 characters.</span>
            </label>
            <label className={labelClass}>
              Confirm new password
              <input
                autoComplete="new-password"
                className={inputClass}
                minLength={12}
                onChange={(event) => setConfirmAdminPassword(event.target.value)}
                required
                type="password"
                value={confirmAdminPassword}
              />
            </label>
            <button
              className="w-full rounded-lg bg-cyan-500 px-4 py-3 font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
              disabled={busy}
              type="submit"
            >
              {busy ? 'Changing password…' : 'Change password'}
            </button>
          </form>
        )}
      </div>
    </main>
    </div>
  );
}
