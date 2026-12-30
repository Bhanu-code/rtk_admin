import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BannerForm from './BannerForm';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ImageIcon,
  AlertCircle,
  LayoutTemplate,
} from 'lucide-react';
import { userRequest } from '@/utils/requestMethods';
import { toast } from 'sonner';
import { Loaded } from '@/components/admin/ui';
import { smallPhoto } from "@/utils/photos";

interface Banner {
  id: number;
  title: string;
  subtitle: string;
  imageUrl?: string;
}

const BannerList: React.FC = () => {
  const [editingBanner, setEditingBanner] = useState<Partial<Banner> | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showForm, setShowForm] = useState<boolean>(false);


  const query = useQuery<Banner[], Error>('get-all-banners', async () => (await userRequest({ url: '/banner' })).data);
  const banners = query.data ?? [];
  const { refetch } = query;

  const handleDelete = async (id: number): Promise<void> => {
    if (window.confirm('Are you sure you want to delete this banner?')) {
      try {
        await userRequest({
          url: `/banner/${id}`,
          method: 'DELETE',
        });
        toast.success('Banner deleted');
        refetch();
      } catch (error: any) {
        toast.error(error.message);
      }
    }
  };

  const handleCreateNew = (): void => {
    setEditingBanner({});
    setShowForm(true);
  };

  const handleEdit = (banner: Banner): void => {
    setEditingBanner(banner);
    setShowForm(true);
  };

  const handleFormSuccess = (): void => {
    setEditingBanner(null);
    setShowForm(false);
    refetch();
  };

  const filteredBanners = banners.filter(
    (b) =>
      b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.subtitle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-full bg-slate-950 p-6">
      <div className="space-y-6">

        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl font-semibold text-white">Banners</h1>
            <p className="text-slate-500 text-sm mt-0.5">The large photos at the top of the website's home page</p>
          </div>
          <Button
            onClick={handleCreateNew}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Banner
          </Button>
        </div>

        {/* Form */}
        {showForm && (
          <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
            <BannerForm
              key={editingBanner?.id ?? 'new'} // starts again when another banner is chosen
              banner={editingBanner || undefined}
              onSuccess={handleFormSuccess}
            />
          </div>
        )}

        {/* Search + Stat row */}
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              placeholder="Search by title or subtitle..."
              className="pl-10 bg-slate-900 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Stat chip */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl border border-white/10 bg-slate-900">
            <div className="p-1.5 rounded-lg bg-indigo-500/10">
              <LayoutTemplate className="h-4 w-4 text-indigo-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Banners</p>
              <p className="text-lg font-bold text-slate-100 leading-none">{banners.length}</p>
            </div>
          </div>
        </div>

        {/* Grid */}
        <Loaded queries={[query]}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBanners.length > 0 ? (
            filteredBanners.map((banner) => (
              <div
                key={banner.id}
                className="group rounded-2xl border border-white/10 bg-slate-900 overflow-hidden hover:border-indigo-500/40 transition-all duration-200"
              >
                {/* Image */}
                <div className="relative h-44 bg-slate-950">
                  {banner.imageUrl ? (
                    <img
                      src={smallPhoto(banner.imageUrl, 640)}
                      alt={banner.title}
                      className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <ImageIcon className="h-10 w-10 text-slate-600" />
                    </div>
                  )}
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
                </div>

                {/* Content */}
                <div className="p-4">
                  <h3 className="font-semibold text-slate-100 truncate">{banner.title || <span className="font-normal text-slate-500">No title</span>}</h3>
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">{banner.subtitle}</p>

                  <div className="mt-4 pt-4 border-t border-white/10 flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1 border-white/10 bg-transparent text-slate-300 hover:bg-white/5 hover:text-slate-100 flex items-center justify-center gap-2"
                      onClick={() => handleEdit(banner)}
                    >
                      <Edit2 className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      className="border-white/10 bg-transparent text-red-400 hover:bg-red-500/10 hover:border-red-500/40 hover:text-red-400 px-3"
                      aria-label={`Delete ${banner.title || 'banner'}`}
                      onClick={() => handleDelete(banner.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-white/10">
              <div className="p-4 rounded-full bg-slate-950 mb-4">
                <AlertCircle className="h-8 w-8 text-slate-600" />
              </div>
              <h3 className="text-slate-300 font-medium">No banners found</h3>
              <p className="text-slate-600 text-sm mt-1">
                {searchTerm ? 'Try a different search term' : 'Add a new banner to get started'}
              </p>
              {!searchTerm && (
                <Button
                  onClick={handleCreateNew}
                  className="mt-5 bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Banner
                </Button>
              )}
            </div>
          )}
        </div>
        </Loaded>
      </div>
    </div>
  );
};

export default BannerList;