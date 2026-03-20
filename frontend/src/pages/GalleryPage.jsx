import { useState } from 'react'
import { Image, Heart, MessageCircle, Plus, Grid, LayoutGrid, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useAlbums, usePhotos } from '@/hooks/useApi'
import { Card, SectionHeader, EmptyState, PageLoader, Button, Badge, StatCard } from '@/components/ui'
import { cn, formatDate, initials, getMemberColorById } from '@/utils/helpers'
import { galleryService } from '@/services/apiServices'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

// Placeholder photos since we don't have real images in demo
const DEMO_PHOTOS = [
  { id:'p1', emoji:'🍽️', title:'Potluck feast',       date:'2025-12-20', tags:['potluck','food'],   _count:{likes:4,comments:2}, album:'potluck' },
  { id:'p2', emoji:'🏖️', title:'Beach sunset',        date:'2025-07-06', tags:['vacation','sunset'], _count:{likes:7,comments:1}, album:'beach' },
  { id:'p3', emoji:'🎂', title:"Emma's birthday",     date:'2025-04-05', tags:['birthday','emma'],   _count:{likes:9,comments:5}, album:'birthday' },
  { id:'p4', emoji:'🌊', title:'Jake surfing',         date:'2025-07-07', tags:['vacation','jake'],   _count:{likes:3,comments:0}, album:'beach' },
  { id:'p5', emoji:'🎄', title:'Christmas morning',    date:'2025-12-25', tags:['christmas'],         _count:{likes:6,comments:3}, album:'xmas' },
  { id:'p6', emoji:'🌸', title:'Spring picnic',        date:'2025-04-20', tags:['picnic','outdoors'], _count:{likes:2,comments:0}, album:'spring' },
  { id:'p7', emoji:'🎃', title:'Halloween costumes',   date:'2025-10-31', tags:['halloween','kids'],  _count:{likes:5,comments:2}, album:'halloween' },
  { id:'p8', emoji:'📚', title:'First day of school',  date:'2025-09-02', tags:['school','kids'],     _count:{likes:8,comments:4}, album:'school' },
  { id:'p9', emoji:'🦀', title:'Seafood dinner',       date:'2025-07-08', tags:['vacation','food'],   _count:{likes:4,comments:1}, album:'beach' },
  { id:'p10',emoji:'🎁', title:'Gift unwrapping',      date:'2025-12-25', tags:['christmas','gifts'], _count:{likes:5,comments:2}, album:'xmas' },
  { id:'p11',emoji:'🏄', title:'Family sandcastle',    date:'2025-07-05', tags:['vacation','kids'],   _count:{likes:6,comments:3}, album:'beach' },
  { id:'p12',emoji:'🌺', title:'Grandma in garden',   date:'2025-04-22', tags:['grandma','garden'],  _count:{likes:4,comments:1}, album:'spring' },
]

const DEMO_ALBUMS = [
  { id:'a1', name:'Potluck 2025',    emoji:'🍽️', color:'#FAEEDA', _count:{photos:5}  },
  { id:'a2', name:'Beach Trip 2025', emoji:'🏖️', color:'#E6F1FB', _count:{photos:8}  },
  { id:'a3', name:"Emma's Birthday", emoji:'🎂', color:'#FBEAF0', _count:{photos:6}  },
  { id:'a4', name:'Christmas 2025',  emoji:'🎄', color:'#EAF3DE', _count:{photos:10} },
  { id:'a5', name:'Spring Picnic',   emoji:'🌸', color:'#FBEAF0', _count:{photos:4}  },
  { id:'a6', name:'Halloween 2025',  emoji:'🎃', color:'#FCEBEB', _count:{photos:7}  },
]

export default function GalleryPage() {
  const [view, setView] = useState('grid')
  const [activeTab, setActiveTab] = useState('all')
  const [activeAlbum, setActiveAlbum] = useState(null)
  const [lightboxPhoto, setLightboxPhoto] = useState(null)
  const [likedPhotos, setLikedPhotos] = useState(new Set(['p3','p5','p7','p10']))

  const photos  = activeAlbum ? DEMO_PHOTOS.filter(p => p.album === activeAlbum) : DEMO_PHOTOS
  const albums  = DEMO_ALBUMS

  function toggleLike(id) {
    setLikedPhotos(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const lightboxIdx = lightboxPhoto ? photos.findIndex(p => p.id === lightboxPhoto.id) : -1

  return (
    <div className="space-y-5">
      <SectionHeader title="Family gallery" subtitle="Shared memories · Albums · Moments"
        action={<Button variant="primary"><Plus className="w-4 h-4" /> Upload photos</Button>} />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total photos" value={DEMO_PHOTOS.length} icon={Image} iconClass="bg-purple-50 text-purple-500" />
        <StatCard label="Albums" value={DEMO_ALBUMS.length} />
        <StatCard label="Favorites" value={likedPhotos.size} />
        <StatCard label="Contributors" value={4} />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <div className="flex gap-1 bg-surface-100 p-1 rounded-xl">
          {['all','albums','favorites'].map(t => (
            <button key={t} onClick={() => setActiveTab(t)} className={cn('px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all', activeTab===t ? 'bg-white text-surface-900 shadow-sm' : 'text-surface-500 hover:text-surface-700')}>
              {t}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1">
          <button onClick={() => setView('grid')} className={cn('w-8 h-8 rounded-lg flex items-center justify-center transition-colors', view==='grid' ? 'bg-surface-200' : 'hover:bg-surface-100')}><Grid className="w-4 h-4" /></button>
          <button onClick={() => setView('masonry')} className={cn('w-8 h-8 rounded-lg flex items-center justify-center transition-colors', view==='masonry' ? 'bg-surface-200' : 'hover:bg-surface-100')}><LayoutGrid className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Albums tab */}
      {activeTab === 'albums' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {albums.map(album => (
            <button key={album.id} onClick={() => { setActiveAlbum(album.id); setActiveTab('all') }}
              className="card p-4 text-center hover:shadow-card-md transition-all active:scale-95">
              <div className="w-full h-20 rounded-xl flex items-center justify-center text-4xl mb-3" style={{ background: album.color }}>
                {album.emoji}
              </div>
              <p className="text-sm font-semibold text-surface-900 truncate">{album.name}</p>
              <p className="text-xs text-surface-400 mt-0.5">{album._count.photos} photos</p>
            </button>
          ))}
        </div>
      )}

      {/* Photos grid */}
      {activeTab !== 'albums' && (
        <>
          {activeAlbum && (
            <button onClick={() => setActiveAlbum(null)} className="flex items-center gap-1 text-sm text-brand-600 font-medium hover:text-brand-700">
              <ChevronLeft className="w-4 h-4" /> All photos
            </button>
          )}
          <div className={cn(view === 'grid' ? 'grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3' : 'columns-2 md:columns-3 lg:columns-4 gap-3')}>
            {(activeTab === 'favorites' ? photos.filter(p => likedPhotos.has(p.id)) : photos).map(photo => (
              <div key={photo.id} className={cn('relative group cursor-pointer overflow-hidden rounded-2xl', view === 'masonry' && 'break-inside-avoid mb-3')} onClick={() => setLightboxPhoto(photo)}>
                <div className={cn('w-full flex items-center justify-center bg-surface-100', view === 'grid' ? 'aspect-square' : 'min-h-28')} style={{ fontSize: view === 'grid' ? '2.5rem' : '3rem', paddingTop: view === 'masonry' ? '1.5rem' : 0, paddingBottom: view === 'masonry' ? '1.5rem' : 0 }}>
                  {photo.emoji}
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl">
                  <div className="absolute bottom-0 left-0 right-0 p-2.5">
                    <p className="text-white text-xs font-medium truncate">{photo.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-white/70 text-2xs flex items-center gap-0.5"><Heart className="w-3 h-3" />{photo._count.likes}</span>
                      <span className="text-white/70 text-2xs flex items-center gap-0.5"><MessageCircle className="w-3 h-3" />{photo._count.comments}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); toggleLike(photo.id) }}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
                >
                  <Heart className={cn('w-3.5 h-3.5', likedPhotos.has(photo.id) ? 'fill-red-500 text-red-500' : 'text-surface-500')} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Lightbox */}
      {lightboxPhoto && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setLightboxPhoto(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors z-10">
            <X className="w-5 h-5" />
          </button>
          {lightboxIdx > 0 && (
            <button onClick={e => { e.stopPropagation(); setLightboxPhoto(photos[lightboxIdx-1]) }} className="absolute left-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 z-10">
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {lightboxIdx < photos.length - 1 && (
            <button onClick={e => { e.stopPropagation(); setLightboxPhoto(photos[lightboxIdx+1]) }} className="absolute right-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 z-10">
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
          <div className="flex gap-6 items-start max-w-4xl w-full" onClick={e => e.stopPropagation()}>
            <div className="flex-1 flex items-center justify-center bg-white/5 rounded-2xl min-h-64" style={{ fontSize: '8rem' }}>
              {lightboxPhoto.emoji}
            </div>
            <div className="w-64 flex-shrink-0">
              <h3 className="font-semibold text-white text-lg mb-1">{lightboxPhoto.title}</h3>
              <p className="text-white/50 text-sm mb-4">{formatDate(lightboxPhoto.date)}</p>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {lightboxPhoto.tags?.map(t => <span key={t} className="text-2xs bg-white/10 text-white/70 px-2 py-0.5 rounded-full">#{t}</span>)}
              </div>
              <div className="flex gap-3">
                <button onClick={() => toggleLike(lightboxPhoto.id)} className="flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors">
                  <Heart className={cn('w-4 h-4', likedPhotos.has(lightboxPhoto.id) && 'fill-red-500 text-red-500')} />
                  {lightboxPhoto._count.likes + (likedPhotos.has(lightboxPhoto.id) ? 1 : 0)}
                </button>
                <span className="flex items-center gap-1.5 text-sm text-white/70">
                  <MessageCircle className="w-4 h-4" /> {lightboxPhoto._count.comments}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
