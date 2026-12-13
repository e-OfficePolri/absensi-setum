'use client';

import { useState, useEffect, useRef } from 'react';
import { db, storage } from '../firebase';
import {
  collection, addDoc, onSnapshot, query, orderBy, doc, deleteDoc,
  updateDoc, where
} from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { User } from 'firebase/auth';
import Webcam from 'react-webcam';
import toast from 'react-hot-toast';
import { hitungJarakMeter } from '../utils/helper';

type Personel = { id: string; nama: string; nrp: string; [key: string]: any };

export const useAbsensi = (
  isCheckingAuth: boolean,
  currentUser: User | null,
  isAdmin: boolean,
  personel: Personel | null
) => {
  const [statusKehadiran, setStatusKehadiran] = useState('Hadir');
  const [loading, setLoading] = useState(false);
  const [daftarAbsen, setDaftarAbsen] = useState<any[]>([]);
  const [daftarPegawai, setDaftarPegawai] = useState<any[]>([]);
  const [kameraTerbuka, setKameraTerbuka] = useState(false);
  const webcamRef = useRef<Webcam>(null);

  useEffect(() => {
    if (isCheckingAuth || !currentUser) return;

    const absensiCollection = collection(db, 'absensi_harian');
    const q = isAdmin
      ? query(absensiCollection, orderBy('waktu_masuk', 'desc'))
      : query(absensiCollection, where('uid_personel', '==', currentUser.uid), orderBy('waktu_masuk', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDaftarAbsen(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => {
      console.error('Gagal memuat absensi:', error);
      toast.error('Data absensi tidak dapat dimuat. Periksa aturan akses Firebase.');
    });

    return () => unsubscribe();
  }, [isCheckingAuth, currentUser, isAdmin]);

  useEffect(() => {
    if (isCheckingAuth || !currentUser || !isAdmin) {
      setDaftarPegawai([]);
      return;
    }

    const q = query(collection(db, 'pegawai'), orderBy('nama', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDaftarPegawai(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => {
      console.error('Gagal memuat personel:', error);
      toast.error('Daftar personel tidak dapat dimuat.');
    });
    return () => unsubscribe();
  }, [isCheckingAuth, currentUser, isAdmin]);

  const handleAbsen = async (absenPersonelHariIni: any, tanggalHariIni: string) => {
    if (!currentUser || !personel?.id) {
      toast.error('Akun belum terhubung dengan data personel. Hubungi Admin.');
      return;
    }

    const jamSekarang = new Date().getHours();
    setLoading(true);
    let loadingToast: string | undefined;

    try {
      if (absenPersonelHariIni && !absenPersonelHariIni.waktu_pulang) {
        if (jamSekarang < 15 || jamSekarang >= 18) {
          toast.error('Absen Pulang hanya pukul 15:00 - 18:00');
          return;
        }

        const imageSrc = webcamRef.current?.getScreenshot();
        if (!imageSrc) {
          toast.error('Gagal mengambil foto. Pastikan kamera menyala.');
          return;
        }

        loadingToast = toast.loading('Memeriksa lokasi GPS...');
        const posisi = await new Promise<GeolocationPosition>((resolve, reject) => {
          if (!navigator.geolocation) return reject(new Error('GPS tidak didukung.'));
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true, timeout: 15000, maximumAge: 0
          });
        });

        const jarak = hitungJarakMeter(posisi.coords.latitude, posisi.coords.longitude, -6.238934, 106.803024);
        if (jarak > 200) {
          toast.dismiss(loadingToast);
          toast.error(`Terlalu jauh! Jarak Anda: ${Math.round(jarak)}m.`);
          return;
        }

        toast.loading('Mengunggah foto selfie pulang...', { id: loadingToast });
        const storageRef = ref(storage, `absensi/${currentUser.uid}/pulang_${tanggalHariIni}.jpg`);
        await uploadString(storageRef, imageSrc, 'data_url');
        const fotoUrl = await getDownloadURL(storageRef);

        await updateDoc(doc(db, 'absensi_harian', absenPersonelHariIni.id), {
          waktu_pulang: new Date().toISOString(),
          foto_pulang: fotoUrl
        });
        toast.dismiss(loadingToast);
        toast.success(`Hati-hati di jalan, ${personel.nama}!`);
      } else {
        if (jamSekarang < 4 || jamSekarang >= 8) {
          toast.error('Absen Masuk hanya pukul 04:00 - 08:00');
          return;
        }

        let fotoUrl: string | null = null;
        if (statusKehadiran === 'Hadir' || statusKehadiran === 'Dinas Luar') {
          const imageSrc = webcamRef.current?.getScreenshot();
          if (!imageSrc) {
            toast.error('Gagal mengambil foto. Pastikan kamera menyala.');
            return;
          }

          loadingToast = toast.loading('Memeriksa lokasi GPS...');
          const posisi = await new Promise<GeolocationPosition>((resolve, reject) => {
            if (!navigator.geolocation) return reject(new Error('GPS tidak didukung.'));
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true, timeout: 15000, maximumAge: 0
            });
          });

          const jarak = hitungJarakMeter(posisi.coords.latitude, posisi.coords.longitude, -6.238934, 106.803024);
          if (jarak > 200) {
            toast.dismiss(loadingToast);
            toast.error(`Terlalu jauh! Jarak Anda: ${Math.round(jarak)}m.`);
            return;
          }

          toast.loading('Mengunggah foto selfie masuk...', { id: loadingToast });
          const storageRef = ref(storage, `absensi/${currentUser.uid}/masuk_${tanggalHariIni}.jpg`);
          await uploadString(storageRef, imageSrc, 'data_url');
          fotoUrl = await getDownloadURL(storageRef);
        } else {
          loadingToast = toast.loading('Menyimpan keterangan absen (Sakit/Izin)...');
        }

        await addDoc(collection(db, 'absensi_harian'), {
          personel_id: personel.id,
          uid_personel: currentUser.uid,
          nama_pegawai: personel.nama,
          nrp: personel.nrp,
          status_kehadiran: statusKehadiran,
          waktu_masuk: new Date().toISOString(),
          ...(fotoUrl && { foto_masuk: fotoUrl })
        });

        if (loadingToast) toast.dismiss(loadingToast);
        toast.success(`Berhasil mencatat: ${statusKehadiran}`);
      }

      setStatusKehadiran('Hadir');
    } catch (error) {
      console.error('Gagal memproses absensi:', error);
      if (loadingToast) toast.dismiss(loadingToast);
      toast.error('Gagal memproses absensi. Periksa koneksi dan izin GPS/kamera.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (id: string, namaLama: string) => {
    const namaBaru = window.prompt('Perbaiki nama personel:', namaLama);
    if (namaBaru && namaBaru !== namaLama) {
      await updateDoc(doc(db, 'absensi_harian', id), { nama_pegawai: namaBaru });
      toast.success('Data diperbarui!');
    }
  };

  const handleHapus = async (id: string) => {
    if (window.confirm('Yakin ingin menghapus?')) {
      await deleteDoc(doc(db, 'absensi_harian', id));
      toast.success('Data dihapus!');
    }
  };

  return {
    statusKehadiran, setStatusKehadiran, loading, daftarAbsen, daftarPegawai,
    kameraTerbuka, setKameraTerbuka, webcamRef, handleAbsen, handleEdit, handleHapus
  };
};
