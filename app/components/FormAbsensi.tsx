import React from 'react';
import Webcam from 'react-webcam';

interface Personel {
  nama: string;
  nrp: string;
  pangkat?: string;
}

interface FormAbsensiProps {
  butuhKamera: boolean;
  kameraTerbuka: boolean;
  setKameraTerbuka: (b: boolean) => void;
  webcamRef: React.RefObject<Webcam>;
  personel: Personel;
  absenPegawaiHariIni: any;
  statusKehadiran: string;
  setStatusKehadiran: (status: string) => void;
  handleAbsen: () => void;
  tombolDisable: boolean;
  loading: boolean;
  teksTombol: string;
  warnaTombol: string;
}

export default function FormAbsensi({
  butuhKamera, kameraTerbuka, setKameraTerbuka, webcamRef, personel,
  absenPegawaiHariIni, statusKehadiran, setStatusKehadiran, handleAbsen,
  tombolDisable, loading, teksTombol, warnaTombol
}: FormAbsensiProps) {
  return (
    <div style={{ background: 'white', padding: '2rem', borderRadius: '12px', boxShadow: '0 8px 20px rgba(0,0,0,0.04)', marginBottom: '2.5rem' }}>
      <h2 style={{ margin: '0 0 1.5rem 0', color: '#001f3f', fontSize: '1.3rem', fontWeight: '700', borderBottom: '2px solid #eee', paddingBottom: '0.8rem' }}>Form Absensi</h2>

      <div style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px', marginBottom: '1.25rem' }}>
        <strong>{personel.nama}</strong>
        <div style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '4px' }}>
          {personel.pangkat || 'Personel'} · NRP/NIP: {personel.nrp}
        </div>
        <small style={{ color: '#64748b' }}>Identitas diambil dari akun login dan tidak dapat dipilih atau diganti saat absensi.</small>
      </div>

      {butuhKamera && (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem', background: '#f8f9fa', padding: '1.5rem', borderRadius: '12px', border: '1px dashed #ccc' }}>
          {!kameraTerbuka ? (
            <button type="button" onClick={() => setKameraTerbuka(true)} style={{ padding: '0.9rem 2rem', background: '#17a2b8', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}>
              📷 Buka Kamera untuk Absen
            </button>
          ) : (
            <>
              <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" videoConstraints={{ facingMode: 'user' }} style={{ width: '100%', maxWidth: '280px', borderRadius: '12px', border: '4px solid #001f3f' }} />
              <p style={{ fontSize: '0.95rem', color: '#001f3f', marginTop: '12px', fontWeight: 'bold' }}>📸 Posisikan wajah Anda di dalam bingkai</p>
              <button type="button" onClick={() => setKameraTerbuka(false)} style={{ marginTop: '10px', padding: '0.5rem 1rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>❌ Tutup Kamera</button>
            </>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
        {(!absenPegawaiHariIni || absenPegawaiHariIni.waktu_pulang) && (
          <select className="modern-input" value={statusKehadiran} onChange={(e) => setStatusKehadiran(e.target.value)} style={{ padding: '0.9rem', borderRadius: '8px', border: '1px solid #d1d5db', background: 'white', fontWeight: '600', fontSize: '1rem', color: '#333' }}>
            <option value="Hadir">✔️ Hadir</option>
            <option value="Sakit">💊 Sakit</option>
            <option value="Izin">📄 Izin</option>
            <option value="Dinas Luar">🚗 Dinas Luar</option>
          </select>
        )}
        <button type="button" onClick={handleAbsen} disabled={tombolDisable} style={{ padding: '0.9rem 2rem', background: warnaTombol, color: 'white', border: 'none', borderRadius: '8px', cursor: tombolDisable ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '1rem', minWidth: '160px' }}>
          {loading ? 'Memproses...' : teksTombol}
        </button>
      </div>
    </div>
  );
}
