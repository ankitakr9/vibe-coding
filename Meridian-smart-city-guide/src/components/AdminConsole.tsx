import React, { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  CATEGORY_LABELS,
  Place,
  PlaceCategory,
  PlaceFormInput,
  PlaceStatus,
  PriceTier,
  SCHEMA_LIMITS,
} from '../types/cityGuide';
import { IMAGE_PRESETS } from '../data/starterPlaces';
import {
  createPlace,
  deletePlace,
  listAllPlacesForAdmin,
  seedStarterPlaces,
  updatePlace,
  validatePlaceInput,
} from '../services/cityGuideService';

interface AdminConsoleProps {
  onCatalogUpdated: () => Promise<void>;
  onNotify: (message: string) => void;
}

const EMPTY_FORM: PlaceFormInput = {
  name: '',
  category: 'hotel',
  city: '',
  neighborhood: '',
  address: '',
  summary: '',
  description: '',
  priceTier: '$$$',
  rating: 4.7,
  hours: 'Daily 09:00–21:00',
  highlights: [],
  imageUrl: IMAGE_PRESETS[1].url,
  website: '',
  featured: false,
  status: 'published',
};

export function AdminConsole({ onCatalogUpdated, onNotify }: AdminConsoleProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();

  const [records, setRecords] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PlaceCategory>('all');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PlaceFormInput>(EMPTY_FORM);
  const [highlightsText, setHighlightsText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAdminRecords = async () => {
    setLoading(true);
    try {
      const items = await listAllPlacesForAdmin();
      setRecords(items);
    } catch {
      onNotify('Unable to load catalog records from Firestore.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminRecords();
    }
  }, [isAdmin]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.neighborhood.toLowerCase().includes(q)
      );
    });
  }, [records, searchTerm, categoryFilter]);

  const metrics = useMemo(() => {
    return {
      total: records.length,
      published: records.filter((r) => r.status === 'published').length,
      hotels: records.filter((r) => r.category === 'hotel').length,
      restaurants: records.filter((r) => r.category === 'restaurant').length,
      attractions: records.filter((r) => r.category === 'attraction').length,
    };
  }, [records]);

  const openCreateDrawer = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setHighlightsText('');
    setFormError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (place: Place) => {
    setEditingId(place.id);
    setForm({
      name: place.name,
      category: place.category,
      city: place.city,
      neighborhood: place.neighborhood,
      address: place.address,
      summary: place.summary,
      description: place.description,
      priceTier: place.priceTier,
      rating: place.rating,
      hours: place.hours,
      highlights: place.highlights,
      imageUrl: place.imageUrl,
      website: place.website,
      featured: place.featured,
      status: place.status,
    });
    setHighlightsText(place.highlights.join('\n'));
    setFormError(null);
    setDrawerOpen(true);
  };

  const handleSeedCatalog = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const inserted = await seedStarterPlaces(user.uid);
      if (inserted > 0) {
        onNotify(`Published ${inserted} curated starter listings to Firestore.`);
      } else {
        onNotify('Catalog already contains live Firestore listings.');
      }
      await loadAdminRecords();
      await onCatalogUpdated();
    } catch {
      onNotify('Unable to publish starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);

    const parsedHighlights = highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload: PlaceFormInput = {
      ...form,
      highlights: parsedHighlights,
    };

    const validationErr = validatePlaceInput(payload);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updatePlace(editingId, payload);
        onNotify(`Updated "${payload.name}".`);
      } else {
        await createPlace(payload, user.uid);
        onNotify(`Added "${payload.name}" to the city directory.`);
      }
      setDrawerOpen(false);
      await loadAdminRecords();
      await onCatalogUpdated();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async (placeId: string) => {
    try {
      await deletePlace(placeId);
      setConfirmDeleteId(null);
      onNotify('Listing permanently deleted.');
      await loadAdminRecords();
      await onCatalogUpdated();
    } catch {
      onNotify('Unable to delete listing.');
    }
  };

  if (!user) {
    return (
      <section className="max-w-[1240px] mx-auto px-6 py-16">
        <div className="max-w-xl bg-white border border-[#E4E2DC] rounded-xl p-8 sm:p-10">
          <p className="text-xs font-mono text-[#5C5A54] mb-2">Admin Module</p>
          <h1 className="font-serif text-3xl font-medium text-[#141413] mb-3">
            Administrator Sign-In Required
          </h1>
          <p className="text-sm text-[#5C5A54] leading-relaxed mb-6">
            Sign in with an authorized administrator account to add new city places, edit hotel or
            restaurant details, and manage published status in Firestore.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-[1240px] mx-auto px-6 py-16">
        <div className="max-w-xl bg-white border border-[#E4E2DC] rounded-xl p-8 sm:p-10">
          <ShieldAlert className="w-6 h-6 text-[#9A3412] mb-3" aria-hidden="true" />
          <p className="text-xs font-mono text-[#9A3412] mb-1">Access Restricted</p>
          <h1 className="font-serif text-2xl font-medium text-[#141413] mb-3">
            Standard Traveler Account
          </h1>
          <p className="text-sm text-[#5C5A54] leading-relaxed mb-4">
            Your account (<span className="font-mono text-[#141413]">{user.email}</span>) has
            traveler permissions to save itineraries and publish field notes, but cannot modify the
            master city directory.
          </p>
          <p className="text-xs text-[#78756E] leading-relaxed">
            Catalog updates are restricted by Firestore security rules to verified administrators
            (workspace owner <span className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</span> or users
            granted access in the <span className="font-mono">admins</span> collection).
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1240px] mx-auto px-6 py-10">
      {/* Admin Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E4E2DC] mb-8">
        <div>
          <p className="text-xs font-mono text-[#5C5A54] mb-1">Admin Module / City Directory</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#141413]">
            Catalog Management
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {records.length === 0 && !loading && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedCatalog()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#141413] bg-white border border-[#DCD9D0] rounded-lg hover:border-[#1D3557] hover:text-[#1D3557] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-4 h-4" aria-hidden="true" />
              <span>{seeding ? 'Publishing...' : 'Publish Starter Catalog (9)'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add New Place</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Strip (Flat hairline structure, tabular numerals) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8 bg-white border border-[#E4E2DC] rounded-xl p-5">
        <div>
          <p className="text-xs text-[#5C5A54]">Total Records</p>
          <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums mt-1">
            {metrics.total}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5C5A54]">Published</p>
          <p className="font-mono text-2xl font-medium text-[#14532D] tabular-nums mt-1">
            {metrics.published}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5C5A54]">Hotels</p>
          <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums mt-1">
            {metrics.hotels}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5C5A54]">Restaurants</p>
          <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums mt-1">
            {metrics.restaurants}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5C5A54]">Attractions</p>
          <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums mt-1">
            {metrics.attractions}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search
            className="w-4 h-4 text-[#78756E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter listings by name, city, or neighborhood..."
            className="w-full h-10 pl-10 pr-3.5 text-sm bg-white border border-[#DCD9D0] rounded-lg text-[#141413] placeholder:text-[#8A877F] focus:outline-none focus:border-[#1D3557]"
          />
        </div>

        <div
          role="group"
          aria-label="Admin category filter"
          className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'hotel', label: 'Hotels' },
              { id: 'restaurant', label: 'Restaurants' },
              { id: 'attraction', label: 'Attractions' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#5C5A54] hover:text-[#141413]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* High-Density Data Table */}
      <div className="bg-white border border-[#E4E2DC] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            <div className="h-10 bg-[#F4F2EC] rounded animate-pulse" />
            <div className="h-10 bg-[#F4F2EC] rounded animate-pulse" />
            <div className="h-10 bg-[#F4F2EC] rounded animate-pulse" />
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center">
            <h2 className="font-serif text-xl font-medium text-[#141413] mb-2">
              {records.length === 0
                ? 'No live Firestore listings yet'
                : 'No listings match your filter'}
            </h2>
            <p className="text-sm text-[#5C5A54] max-w-md mx-auto mb-6">
              {records.length === 0
                ? 'Publish the 9 curated starter city places to Firestore or create your first custom listing.'
                : 'Try adjusting your search phrase or switching categories.'}
            </p>
            {records.length === 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedCatalog()}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] cursor-pointer"
                >
                  {seeding ? 'Publishing...' : 'Publish Starter Catalog'}
                </button>
                <button
                  type="button"
                  onClick={openCreateDrawer}
                  className="px-4 py-2 text-sm font-medium text-[#141413] bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg hover:border-[#1D3557] cursor-pointer"
                >
                  Create Blank Entry
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E2DC] bg-[#FAF9F6] text-xs font-medium text-[#5C5A54]">
                  <th className="py-3 px-4">Place Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Rating</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4] text-sm">
                {filteredRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#141413]">{item.name}</p>
                      <p className="text-xs text-[#78756E] truncate max-w-[260px]">
                        {item.address}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C5A54] whitespace-nowrap">
                      {CATEGORY_LABELS[item.category]}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-[#141413]">{item.city}</span>
                      <span className="text-[#8A877F]"> · {item.neighborhood}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#5C5A54] tabular-nums">
                      {item.priceTier}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#141413] tabular-nums">
                      {item.rating.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          item.status === 'published'
                            ? 'text-[#14532D] font-medium'
                            : 'text-[#78756E]'
                        }
                      >
                        {item.status === 'published' ? 'Published' : 'Archived'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleConfirmDelete(item.id)}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-[#9A3412] rounded hover:bg-[#7C2D12] cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs text-[#5C5A54] hover:text-[#141413] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(item)}
                            aria-label={`Edit ${item.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#141413] bg-[#F8F7F4] border border-[#DCD9D0] rounded-md hover:border-[#1D3557] hover:text-[#1D3557] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="inline-flex items-center justify-center p-1.5 text-[#9A3412] bg-white border border-[#DCD9D0] rounded-md hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Form Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-form-title"
          className="fixed inset-0 z-50 flex justify-end bg-black/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-[#DCD9D0] p-6 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E4E2DC] mb-6">
              <div>
                <p className="text-xs font-mono text-[#5C5A54] mb-1">
                  {editingId ? 'Edit Directory Record' : 'New Directory Record'}
                </p>
                <h2 id="admin-form-title" className="font-serif text-2xl font-medium text-[#141413]">
                  {editingId ? `Update ${form.name || 'Place'}` : 'Add City Listing'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close form"
                className="p-2 text-[#5C5A54] hover:text-[#141413] rounded-lg hover:bg-[#F8F7F4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleFormSubmit(e)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="place-name" className="block text-xs font-medium text-[#353430] mb-1">
                    Place Name
                  </label>
                  <input
                    id="place-name"
                    type="text"
                    required
                    minLength={SCHEMA_LIMITS.placeName.min}
                    maxLength={SCHEMA_LIMITS.placeName.max}
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g., Hotel Schweizerhof"
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="place-category"
                    className="block text-xs font-medium text-[#353430] mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="place-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value as PlaceCategory }))
                    }
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                  >
                    <option value="hotel">Hotel</option>
                    <option value="restaurant">Restaurant</option>
                    <option value="attraction">Tourist Attraction</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="place-city" className="block text-xs font-medium text-[#353430] mb-1">
                    City
                  </label>
                  <input
                    id="place-city"
                    type="text"
                    required
                    minLength={SCHEMA_LIMITS.city.min}
                    maxLength={SCHEMA_LIMITS.city.max}
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    placeholder="e.g., Zurich"
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="place-neighborhood"
                    className="block text-xs font-medium text-[#353430] mb-1"
                  >
                    Neighborhood / District
                  </label>
                  <input
                    id="place-neighborhood"
                    type="text"
                    required
                    minLength={SCHEMA_LIMITS.neighborhood.min}
                    maxLength={SCHEMA_LIMITS.neighborhood.max}
                    value={form.neighborhood}
                    onChange={(e) => setForm((f) => ({ ...f, neighborhood: e.target.value }))}
                    placeholder="e.g., Old Town"
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="place-address" className="block text-xs font-medium text-[#353430] mb-1">
                  Street Address
                </label>
                <input
                  id="place-address"
                  type="text"
                  required
                  minLength={SCHEMA_LIMITS.address.min}
                  maxLength={SCHEMA_LIMITS.address.max}
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="Bahnhofplatz 7, 8001 Zurich"
                  className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="place-price" className="block text-xs font-medium text-[#353430] mb-1">
                    Price Tier
                  </label>
                  <select
                    id="place-price"
                    value={form.priceTier}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, priceTier: e.target.value as PriceTier }))
                    }
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white font-mono"
                  >
                    <option value="$">$ — Budget / Free</option>
                    <option value="$$">$$ — Moderate</option>
                    <option value="$$$">$$$ — Upscale</option>
                    <option value="$$$$">$$$$ — Luxury</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="place-rating" className="block text-xs font-medium text-[#353430] mb-1">
                    Rating (1.0 – 5.0)
                  </label>
                  <input
                    id="place-rating"
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    required
                    value={form.rating}
                    onChange={(e) => setForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="place-status" className="block text-xs font-medium text-[#353430] mb-1">
                    Visibility
                  </label>
                  <select
                    id="place-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as PlaceStatus }))
                    }
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                  >
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="place-hours" className="block text-xs font-medium text-[#353430] mb-1">
                    Hours / Schedule
                  </label>
                  <input
                    id="place-hours"
                    type="text"
                    required
                    minLength={SCHEMA_LIMITS.hours.min}
                    maxLength={SCHEMA_LIMITS.hours.max}
                    value={form.hours}
                    onChange={(e) => setForm((f) => ({ ...f, hours: e.target.value }))}
                    placeholder="Daily 09:00–21:00"
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="place-website"
                    className="block text-xs font-medium text-[#353430] mb-1"
                  >
                    Official Website (https://)
                  </label>
                  <input
                    id="place-website"
                    type="url"
                    maxLength={SCHEMA_LIMITS.websiteMax}
                    value={form.website}
                    onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                    placeholder="https://example.com"
                    className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="place-image-preset" className="block text-xs font-medium text-[#353430] mb-1">
                  Editorial Photography Preset
                </label>
                <select
                  id="place-image-preset"
                  value={
                    IMAGE_PRESETS.some((p) => p.url === form.imageUrl) ? form.imageUrl : '__custom'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom') {
                      setForm((f) => ({ ...f, imageUrl: e.target.value }));
                    }
                  }}
                  className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                  {!IMAGE_PRESETS.some((p) => p.url === form.imageUrl) && (
                    <option value="__custom">Custom HTTPS Image URL</option>
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="place-summary" className="block text-xs font-medium text-[#353430] mb-1">
                  Short Editorial Summary (10–240 chars)
                </label>
                <textarea
                  id="place-summary"
                  rows={2}
                  required
                  minLength={SCHEMA_LIMITS.summary.min}
                  maxLength={SCHEMA_LIMITS.summary.max}
                  value={form.summary}
                  onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                  placeholder="One-sentence curatorial summary displayed on directory cards..."
                  className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="place-description"
                  className="block text-xs font-medium text-[#353430] mb-1"
                >
                  Full Description (20–1600 chars)
                </label>
                <textarea
                  id="place-description"
                  rows={4}
                  required
                  minLength={SCHEMA_LIMITS.description.min}
                  maxLength={SCHEMA_LIMITS.description.max}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Detailed architectural, culinary, or visitor background..."
                  className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="place-highlights"
                  className="block text-xs font-medium text-[#353430] mb-1"
                >
                  Key Highlights (one per line, max 6)
                </label>
                <textarea
                  id="place-highlights"
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder={'Direct lakeside tram access\nSeasonal rooftop courtyard'}
                  className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm text-[#141413] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                  className="w-4 h-4 accent-[#1D3557] rounded"
                />
                <span>Feature in Lead Editorial Selection</span>
              </label>

              {formError && (
                <p className="text-xs text-[#9A3412] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2" role="alert">
                  {formError}
                </p>
              )}

              <div className="pt-4 border-t border-[#E4E2DC] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-[#5C5A54] bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg hover:text-[#141413] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Create Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
