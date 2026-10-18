import React, {
  createContext, useState, useContext, useCallback, useEffect,
} from 'react';
import { supabaseFetch } from './SupabaseContext';
import { useAuth } from './AuthContext';

// ============ TYPES ============
export type Coursier = {
  id: number;
  user_id: string;
  nom: string;
  email: string;
  telephone: string;
  photo: string;
  numero_cni: string;
  photo_cni: string;
  quartier: string;
  zone_preferee: string;
  status: string;
  is_online: boolean;
  total_courses: number;
  note_moyenne: number;
};

export type CourseAssignee = {
  id: number;
  reference: string;
  adresse: string;
  telephone: string;
  total: number;
  status: string;
  created_at: string;
  instructions?: string;
  coursier_assigne_at?: string;
  coursier_prepare_at?: string;
};

type CoursierStats = {
  coursesDisponibles: number;
  coursesEnCours: number;
  pendingLivreur: number;
  totalCourses: number;
};

type CoursierContextType = {
  coursier: Coursier | null;
  loading: boolean;
  stats: CoursierStats;
  availableCourses: CourseAssignee[];
  myCourses: CourseAssignee[];
  pendingLivreur: CourseAssignee[];
  reloadCoursier: () => Promise<void>;
  toggleStatus: () => Promise<void>;
  acceptCourse: (courseId: number) => Promise<boolean>;
  updateCourseStatus: (courseId: number, status: string) => Promise<void>;
};

const CoursierContext = createContext<CoursierContextType | undefined>(undefined);

export function CoursierProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser } = useAuth();
  const [coursier, setCoursier] = useState<Coursier | null>(null);
  const [availableCourses, setAvailableCourses] = useState<CourseAssignee[]>([]);
  const [myCourses, setMyCourses] = useState<CourseAssignee[]>([]);
  const [pendingLivreur, setPendingLivreur] = useState<CourseAssignee[]>([]);
  const [loading, setLoading] = useState(true);

  // ============ CHARGER LE COURSIER ============
  const reloadCoursier = useCallback(async () => {
    if (!authUser?.id) {
      setCoursier(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('🏃 Chargement du coursier...');

      const data = await supabaseFetch(
        `coursiers?select=*&user_id=eq.${authUser.id}`
      );

      if (data && data.length > 0) {
        setCoursier(data[0]);
        console.log('✅ Coursier chargé:', data[0].nom);
      } else {
        setCoursier(null);
        console.log('ℹ️ Aucun profil coursier trouvé');
      }
    } catch (err: any) {
      console.error('❌ Erreur chargement coursier:', err.message);
      setCoursier(null);
    } finally {
      setLoading(false);
    }
  }, [authUser?.id]);

  // ============ CHARGER LES COURSES DISPONIBLES ============
  const loadAvailableCourses = useCallback(async () => {
    if (!coursier || !coursier.is_online) {
      setAvailableCourses([]);
      return;
    }

    try {
      console.log('📦 Chargement des courses disponibles...');

      // Commandes en attente SANS coursier assigné
      const data = await supabaseFetch(
        `commandes?select=id,reference,adresse,telephone,total,status,created_at,instructions&status=eq.en_attente&coursier_id=is.null&order=created_at.asc`
      );

      setAvailableCourses(data || []);
      console.log('✅ Courses disponibles:', data?.length || 0);
    } catch (err: any) {
      console.error('❌ Erreur courses dispo:', err.message);
      setAvailableCourses([]);
    }
  }, [coursier]);

  // ============ CHARGER MES COURSES ============
  const loadMyCourses = useCallback(async () => {
    if (!coursier?.user_id) {
      setMyCourses([]);
      setPendingLivreur([]);
      return;
    }

    try {
      console.log('📋 Chargement de mes courses...');

      // ✅ Courses ACTIVES (acceptées mais pas encore terminées)
      const activeData = await supabaseFetch(
        `commandes?select=*&coursier_id=eq.${coursier.user_id}&status=eq.confirmee&order=coursier_assigne_at.desc`
      );
      setMyCourses(activeData || []);
      console.log('✅ Mes courses actives:', activeData?.length || 0);

      // ✅ Courses EN ATTENTE LIVREUR (terminées par coursier, pas encore prises)
      const pendingData = await supabaseFetch(
        `commandes?select=*&coursier_id=eq.${coursier.user_id}&status=eq.en_cours&coursier_prepare_at=not.is.null&livreur_id=is.null&order=coursier_prepare_at.desc`
      );
      setPendingLivreur(pendingData || []);
      console.log('✅ En attente livreur:', pendingData?.length || 0);
    } catch (err: any) {
      console.error('❌ Erreur mes courses:', err.message);
      setMyCourses([]);
      setPendingLivreur([]);
    }
  }, [coursier?.user_id]);

  // ============ INITIALISATION ============
  useEffect(() => {
    reloadCoursier();
  }, [reloadCoursier]);

  useEffect(() => {
    if (coursier?.is_online) {
      loadAvailableCourses();
    } else {
      setAvailableCourses([]);
    }
  }, [coursier?.is_online, loadAvailableCourses]);

  useEffect(() => {
    if (coursier) {
      loadMyCourses();
    }
  }, [coursier?.id, loadMyCourses]);

  // ============ TOGGLE STATUT ============
  const toggleStatus = async (): Promise<void> => {
    if (!coursier) return;
    const newStatus = !coursier.is_online;
    console.log('🔄 Statut coursier:', newStatus ? 'EN LIGNE' : 'HORS LIGNE');

    try {
      await supabaseFetch(`coursiers?id=eq.${coursier.id}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({ is_online: newStatus }),
      });

      setCoursier({ ...coursier, is_online: newStatus });
    } catch (err: any) {
      console.error('❌ Erreur toggle:', err.message);
    }
  };

  // ============ ACCEPTER UNE COURSE ============
  const acceptCourse = async (courseId: number): Promise<boolean> => {
    if (!coursier) return false;

    try {
      console.log('✅ Acceptation course:', courseId);

      await supabaseFetch(`commandes?id=eq.${courseId}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          coursier_id: coursier.user_id,
          coursier_nom: coursier.nom,
          coursier_telephone: coursier.telephone,
          coursier_photo: coursier.photo,
          coursier_assigne_at: new Date().toISOString(),
          status: 'confirmee',
        }),
      });

      await loadAvailableCourses();
      await loadMyCourses();

      console.log('✅ Course acceptée');
      return true;
    } catch (err: any) {
      console.error('❌ Erreur acceptation:', err.message);
      return false;
    }
  };

  // ============ METTRE À JOUR STATUT COURSE ============
  const updateCourseStatus = async (
    courseId: number,
    status: string
  ): Promise<void> => {
    if (!coursier) return;

    try {
      const updateBody: any = { status };
      if (status === 'en_cours') {
        updateBody.coursier_prepare_at = new Date().toISOString();
      }

      await supabaseFetch(`commandes?id=eq.${courseId}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify(updateBody),
      });

      // ✅ On incrémente total_courses seulement à la livraison finale
      if (status === 'livré' || status === 'livre' || status === 'termine') {
        await supabaseFetch(`coursiers?id=eq.${coursier.id}`, {
          method: 'PATCH',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({
            total_courses: coursier.total_courses + 1,
          }),
        });
        setCoursier({
          ...coursier,
          total_courses: coursier.total_courses + 1,
        });
      }

      await loadMyCourses();
      console.log('✅ Statut mis à jour:', status);
    } catch (err: any) {
      console.error('❌ Erreur update status:', err.message);
    }
  };

  // ============ STATS ============
  const stats: CoursierStats = {
    coursesDisponibles: availableCourses.length,
    coursesEnCours: myCourses.length,
    pendingLivreur: pendingLivreur.length,
    totalCourses: coursier?.total_courses || 0,
  };

  return (
    <CoursierContext.Provider
      value={{
        coursier,
        loading,
        stats,
        availableCourses,
        myCourses,
        pendingLivreur,
        reloadCoursier,
        toggleStatus,
        acceptCourse,
        updateCourseStatus,
      }}
    >
      {children}
    </CoursierContext.Provider>
  );
}

export function useCoursier() {
  const context = useContext(CoursierContext);
  if (!context) {
    throw new Error('useCoursier must be used within a CoursierProvider');
  }
  return context;
}