import { useEffect, useState, type FormEvent } from 'react';

interface Student {
  id: string;
  name: string;
  email: string;
  major: string;
}

interface StudentStats {
  total: number;
  byMajor: { major: string; count: number }[];
}

const API_URL = 'http://localhost:3001';

async function getErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) return body.message.join(', ');
    if (typeof body.message === 'string') return body.message;
  } catch {}
  return `${fallback} (HTTP ${res.status})`;
}

function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [major, setMajor] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [majorFilter, setMajorFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  async function refreshData(filter: string) {
    try {
      setLoading(true);
      setError(null);
      const query = filter.trim()
        ? `?major=${encodeURIComponent(filter.trim())}`
        : '';

      const [studentsRes, statsRes] = await Promise.all([
        fetch(`${API_URL}/students${query}`),
        fetch(`${API_URL}/students/stats`),
      ]);

      if (!studentsRes.ok) {
        throw new Error(
          await getErrorMessage(studentsRes, 'Gagal memuat data mahasiswa'),
        );
      }
      if (!statsRes.ok) {
        throw new Error(
          await getErrorMessage(statsRes, 'Gagal memuat statistik'),
        );
      }

      const [studentsData, statsData] = (await Promise.all([
        studentsRes.json(),
        statsRes.json(),
      ])) as [Student[], StudentStats];

      setStudents(studentsData);
      setStats(statsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat data mahasiswa',
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      try {
        const [studentsRes, statsRes] = await Promise.all([
          fetch(`${API_URL}/students`),
          fetch(`${API_URL}/students/stats`),
        ]);

        if (!studentsRes.ok) {
          throw new Error(
            await getErrorMessage(studentsRes, 'Gagal memuat data mahasiswa'),
          );
        }
        if (!statsRes.ok) {
          throw new Error(
            await getErrorMessage(statsRes, 'Gagal memuat statistik'),
          );
        }

        const [studentsData, statsData] = (await Promise.all([
          studentsRes.json(),
          statsRes.json(),
        ])) as [Student[], StudentStats];

        if (!cancelled) {
          setStudents(studentsData);
          setStats(statsData);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Gagal memuat data mahasiswa',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);

      const res = await fetch(`${API_URL}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, major }),
      });

      if (!res.ok) {
        throw new Error(
          await getErrorMessage(res, 'Gagal menambahkan mahasiswa'),
        );
      }

      setName('');
      setEmail('');
      setMajor('');
      await refreshData(activeFilter);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menambahkan mahasiswa',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFilter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = majorFilter.trim();
    setActiveFilter(trimmed);
    await refreshData(trimmed);
  }

  async function handleReset() {
    setMajorFilter('');
    setActiveFilter('');
    await refreshData('');
  }

  async function handleDelete(id: string) {
    try {
      setError(null);
      const res = await fetch(`${API_URL}/students/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        throw new Error(
          await getErrorMessage(res, 'Gagal menghapus mahasiswa'),
        );
      }
      await refreshData(activeFilter);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus mahasiswa',
      );
    }
  }

  return (
    <main style={{ maxWidth: 640, margin: '1.5rem auto', padding: '0 1rem' }}>
      <h1>Daftar Mahasiswa</h1>

      {stats && (
        <p>
          Total: <strong>{stats.total}</strong> mahasiswa
          {stats.byMajor.length > 0 &&
            ` (${stats.byMajor.map((m) => `${m.major}: ${m.count}`).join(', ')})`}
        </p>
      )}

      <form
        onSubmit={handleCreate}
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: '0.75rem' }}
      >
        <input
          type="text"
          placeholder="Nama"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Jurusan"
          value={major}
          onChange={(e) => setMajor(e.target.value)}
          required
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Tambah'}
        </button>
      </form>

      <form
        onSubmit={handleFilter}
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: '1rem' }}
      >
        <input
          type="text"
          placeholder="Filter jurusan..."
          value={majorFilter}
          onChange={(e) => setMajorFilter(e.target.value)}
        />
        <button type="submit">Filter</button>
        {activeFilter && (
          <button type="button" onClick={handleReset}>
            Reset
          </button>
        )}
      </form>

      <hr />

      {loading && <p>Memuat data...</p>}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}

      {!loading && !error && students.length === 0 && (
        <p>
          {activeFilter
            ? `Tidak ada mahasiswa di jurusan "${activeFilter}".`
            : 'Belum ada data mahasiswa.'}
        </p>
      )}

      <ul>
        {students.map((student) => (
          <li key={student.id} style={{ marginBottom: '0.5rem' }}>
            <strong>{student.name}</strong> — {student.major} ({student.email}){' '}
            <button type="button" onClick={() => handleDelete(student.id)}>
              Hapus
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default App;
