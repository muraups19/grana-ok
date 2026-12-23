import {
  createContext, useContext, useEffect, useState, ReactNode,
} from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { UserProfile } from '@/types'

interface AuthCtx {
  user: User | null
  profile: UserProfile | null
  session: Session | null
  loading: boolean
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  /** Atualiza campos do perfil (ex.: preferências) e o estado local */
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>
}

const AuthContext = createContext<AuthCtx>({} as AuthCtx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,    setUser   ] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    if (data) setProfile(data as UserProfile)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) loadProfile(session.user.id)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        if (session?.user) {
          loadProfile(session.user.id)
        } else {
          setProfile(null)
        }
      }
    )
    return () => subscription.unsubscribe()
  }, [])

  async function signInWithGoogle() {
    const redirectTo = `${window.location.origin}/dashboard`
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, queryParams: { prompt: 'select_account' } },
    })
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  async function updateProfile(patch: Partial<UserProfile>) {
    if (!user) throw new Error('Não autenticado')
    const { error } = await supabase.from('profiles').update(patch).eq('id', user.id)
    if (error) {
      if (/carry_|column|schema cache/i.test(error.message ?? '')) {
        throw new Error('Execute a migração 004_carry_over.sql no Supabase para usar esta opção.')
      }
      throw error
    }
    setProfile(p => (p ? { ...p, ...patch } : p))
  }

  return (
    <AuthContext.Provider value={{ user, profile, session, loading, signInWithGoogle, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
