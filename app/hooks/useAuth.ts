'use client';

import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

const EMAIL_ADMIN = '98010786@polri.go.id';

export const useAuth = () => {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [personel, setPersonel] = useState<any | null>(null);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (active) router.replace('/login');
        return;
      }

      const adminUser = user.email?.toLowerCase() === EMAIL_ADMIN;
      if (active) {
        setCurrentUser(user);
        setIsAdmin(adminUser);
      }

      // Akun Admin memang bukan akun personel dan tidak memerlukan profil pegawai.
      if (adminUser) {
        if (active) {
          setPersonel(null);
          setIsCheckingAuth(false);
        }
        return;
      }

      try {
        // Identitas personel ditentukan dari UID Firebase, bukan nama yang dipilih pengguna.
        const profileQuery = query(
          collection(db, 'pegawai'),
          where('uidAuth', '==', user.uid),
          limit(1)
        );
        const profileSnapshot = await getDocs(profileQuery);
        if (!active) return;

        if (profileSnapshot.empty) {
          setPersonel(null);
        } else {
          const profileDoc = profileSnapshot.docs[0];
          setPersonel({ id: profileDoc.id, ...profileDoc.data() });
        }
      } catch (error) {
        console.error('Gagal memuat identitas personel:', error);
        if (active) setPersonel(null);
      } finally {
        if (active) setIsCheckingAuth(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.replace('/login');
  };

  return { isCheckingAuth, isAdmin, currentUser, personel, handleLogout };
};
