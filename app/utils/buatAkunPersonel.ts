import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, deleteUser } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db, firebaseConfig } from '../firebase';

export const daftarkanAkunPersonel = async (
  idDokumen: string,
  emailInput: string,
  passwordInput: string
) => {
  const appName = `PendaftaranApp-${idDokumen}`;
  let appPendaftaran: ReturnType<typeof initializeApp> | null = null;
  let userBaru: import('firebase/auth').User | null = null;

  try {
    // Aplikasi Auth terpisah mencegah sesi Admin utama tergantikan.
    appPendaftaran = initializeApp(firebaseConfig, appName);
    const authPendaftaran = getAuth(appPendaftaran);
    const userCredential = await createUserWithEmailAndPassword(
      authPendaftaran,
      emailInput.trim(),
      passwordInput
    );
    userBaru = userCredential.user;

    await updateDoc(doc(db, 'pegawai', idDokumen), {
      email: emailInput.trim(),
      uidAuth: userBaru.uid
    });

    return { sukses: true, pesan: 'Akun berhasil dibuat!' };
  } catch (error: any) {
    console.error('Gagal membuat akun personel:', error);
    // Jika pembuatan profil gagal setelah Auth berhasil, bersihkan akun yatim.
    if (userBaru) {
      try { await deleteUser(userBaru); } catch (cleanupError) {
        console.error('Gagal membersihkan akun Auth yang tidak terhubung:', cleanupError);
      }
    }
    return { sukses: false, pesan: error?.message || 'Terjadi kesalahan saat membuat akun.' };
  } finally {
    if (appPendaftaran) {
      try { await deleteApp(appPendaftaran); } catch (cleanupError) {
        console.error('Gagal menutup aplikasi Firebase sementara:', cleanupError);
      }
    }
  }
};
