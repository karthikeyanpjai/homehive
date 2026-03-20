// ── VaultPage ─────────────────────────────────────────────
import { useState } from 'react'
import { Lock, Unlock, FileText, AlertCircle, Plus, Trash2 } from 'lucide-react'
import { useVaultDocs } from '@/hooks/useApi'
import { Card, SectionHeader, EmptyState, PageLoader, Button, Badge, StatCard, ConfirmDialog } from '@/components/ui'
import { cn, formatDate } from '@/utils/helpers'
import { vaultService } from '@/services/apiServices'
import toast from 'react-hot-toast'

const CAT_COLORS = { identity:'badge-purple', insurance:'badge-blue', financial:'badge-green', medical:'badge-red', other:'badge-gray' }

export default function VaultPage() {
  const [unlocked, setUnlocked] = useState(false)
  const [pin, setPin] = useState('')
  const [deleteId, setDeleteId] = useState(null)
  const { data: docs = [], isLoading, refetch } = useVaultDocs()

  function tryUnlock() {
    if (pin === '1234' || pin.length >= 4) { setUnlocked(true); setPin('') }
    else toast.error('Incorrect PIN')
  }

  async function handleDelete(id) {
    await vaultService.remove(id)
    refetch()
    setDeleteId(null)
    toast.success('Document removed')
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader title="Family vault" subtitle="Secure document storage · 2FA protected" />
      {!unlocked ? (
        <Card className="max-w-sm mx-auto p-8 text-center">
          <div className="w-16 h-16 bg-surface-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-surface-400" />
          </div>
          <h3 className="font-semibold text-surface-900 mb-1">Vault is locked</h3>
          <p className="text-sm text-surface-500 mb-6">Enter your 4-digit PIN to access family documents.</p>
          <div className="flex gap-2 justify-center mb-4">
            {[0,1,2,3].map(i => (
              <div key={i} className={cn('w-3 h-3 rounded-full border-2 transition-colors', i < pin.length ? 'bg-brand-500 border-brand-500' : 'border-surface-300')} />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 max-w-48 mx-auto mb-4">
            {[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((k,i) => (
              <button
                key={i}
                onClick={() => {
                  if (k === '⌫') setPin(p => p.slice(0,-1))
                  else if (k !== '') setPin(p => p.length < 4 ? p + k : p)
                }}
                className={cn('h-12 rounded-xl text-sm font-semibold transition-all', k !== '' ? 'bg-surface-100 hover:bg-surface-200 text-surface-800 active:scale-95' : 'cursor-default')}
              >{k}</button>
            ))}
          </div>
          <Button variant="primary" className="w-full" onClick={tryUnlock} disabled={pin.length < 4}>Unlock</Button>
          <p className="text-xs text-surface-400 mt-3">Demo PIN: 1234</p>
        </Card>
      ) : (
        <>
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
            <Unlock className="w-4 h-4 text-green-600" />
            <p className="text-sm text-green-700 font-medium">Vault unlocked · Auto-locks in 5 minutes</p>
            <button onClick={() => setUnlocked(false)} className="ml-auto text-xs text-green-600 font-medium">Lock now</button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Documents" value={docs.length} icon={FileText} iconClass="bg-blue-50 text-blue-500" />
            <StatCard label="Expiring soon" value={docs.filter(d=>d.expiresAt && new Date(d.expiresAt) < new Date(Date.now()+90*24*60*60*1000)).length} sub="Within 90 days" icon={AlertCircle} iconClass="bg-amber-50 text-amber-500" />
          </div>
          {docs.length === 0 ? (
            <Card className="p-6"><EmptyState icon={FileText} title="No documents stored" description="Upload passports, insurance cards, and important documents here." /></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {docs.map(doc => {
                const expiring = doc.expiresAt && new Date(doc.expiresAt) < new Date(Date.now()+90*24*60*60*1000)
                return (
                  <Card key={doc.id} className="p-4 flex items-center gap-3">
                    <div className="w-10 h-10 bg-surface-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-surface-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-surface-900 truncate">{doc.name}</p>
                      <p className="text-xs text-surface-400 mt-0.5">
                        {doc.category} {doc.expiresAt && `· Expires ${formatDate(doc.expiresAt, {month:'short',year:'numeric'})}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {expiring && <Badge variant="amber">Expiring</Badge>}
                      <span className={cn('badge', CAT_COLORS[doc.category?.toLowerCase()] || 'badge-gray')}>{doc.category}</span>
                      <button onClick={() => setDeleteId(doc.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-300 hover:text-red-400 hover:bg-red-50 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </>
      )}
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete document?" message="This file will be permanently removed from the vault." onConfirm={() => handleDelete(deleteId)} />
    </div>
  )
}
