// Reads just the needed blocks of the Open Buildings 2.5D Temporal GeoTIFFs over HTTP and measures building footprints.
// Format handled: classic little-endian TIFF, 512 px tiles, planar float32 bands, deflate, floating-point predictor.
using System; using System.Collections.Generic; using System.IO; using System.IO.Compression; using System.Net; using System.Threading.Tasks;

public class HeightRaster {
  public double X0, Y1; public int W, H; public ushort[] Height; public byte[] Presence; // 1 m cells; height in cm, presence in %
  const string UA = "osm-driving-game/1.0";
  public static double[] Utm(double lat, double lon, double lon0) {
    double a = 6378137, f = 1 / 298.257223563, k = .9996, e = f * (2 - f), q = e / (1 - e), p = lat * Math.PI / 180, l = (lon - lon0) * Math.PI / 180, s = Math.Sin(p), c = Math.Cos(p), t = Math.Tan(p), n = a / Math.Sqrt(1 - e * s * s), T = t * t, C = q * c * c, A = c * l;
    double m = a * ((1 - e / 4 - 3 * e * e / 64 - 5 * e * e * e / 256) * p - (3 * e / 8 + 3 * e * e / 32 + 45 * e * e * e / 1024) * Math.Sin(2 * p) + (15 * e * e / 256 + 45 * e * e * e / 1024) * Math.Sin(4 * p) - 35 * e * e * e / 3072 * Math.Sin(6 * p));
    return new[] { k * n * (A + (1 - T + C) * A * A * A / 6 + (5 - 18 * T + T * T + 72 * C - 58 * q) * Math.Pow(A, 5) / 120) + 500000, k * (m + n * t * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * Math.Pow(A, 4) / 24 + (61 - 58 * T + T * T + 600 * C - 330 * q) * Math.Pow(A, 6) / 720)) };
  }
  static byte[] Range(string url, long a, long n) {
    for (int k = 0; ; k++) try {
      var r = (HttpWebRequest)WebRequest.Create(url); r.UserAgent = UA; r.Timeout = 60000; r.ReadWriteTimeout = 60000; r.AddRange(a, a + n - 1);
      using (var p = r.GetResponse()) using (var s = p.GetResponseStream()) { var o = new MemoryStream((int)n); s.CopyTo(o); if (o.Length != n) throw new IOException("short read"); return o.ToArray(); }
    } catch (Exception) { if (k >= 3) throw; System.Threading.Thread.Sleep(1500 * (k + 1)); }
  }
  public HeightRaster(double x0, double y0, double x1, double y1) {
    X0 = Math.Floor(x0); Y1 = Math.Ceiling(y1); W = (int)Math.Ceiling(x1 - X0); H = (int)Math.Ceiling(Y1 - y0); Height = new ushort[W * H]; Presence = new byte[W * H]; for (int i = 0; i < Height.Length; i++) Height[i] = ushort.MaxValue;
  }
  public long Bytes;
  // tx, ty: upper left corner of the GeoTIFF in UTM metres, 0.5 m pixels
  public void Load(string url, double tx, double ty) {
    var h = Range(url, 0, 65536); int o = (int)BitConverter.ToUInt32(h, 4), n = BitConverter.ToUInt16(h, o); int size = 0; long offs = 0, lens = 0; int cnt = 0;
    for (int i = 0; i < n; i++) { int q = o + 2 + i * 12, tag = BitConverter.ToUInt16(h, q); if (tag == 256) size = BitConverter.ToUInt16(h, q + 8); if (tag == 324) { cnt = BitConverter.ToInt32(h, q + 4); offs = BitConverter.ToUInt32(h, q + 8); } if (tag == 325) lens = BitConverter.ToUInt32(h, q + 8); }
    int per = (size + 511) / 512, c0 = Math.Max(0, (int)((X0 - tx) * 2) / 512), c1 = Math.Min(per - 1, (int)((X0 + W - tx) * 2) / 512), r0 = Math.Max(0, (int)((ty - Y1) * 2) / 512), r1 = Math.Min(per - 1, (int)((ty - Y1 + H) * 2) / 512); if (X0 + W <= tx || X0 >= tx + size / 2) return;
    var jobs = new List<int[]>(); foreach (int b in new[] { 1, 2 }) for (int r = r0; r <= r1; r++) jobs.Add(new[] { b, r });
    Parallel.ForEach(jobs, new ParallelOptions { MaxDegreeOfParallelism = 4 }, j => {
      int first = j[0] * per * per + j[1] * per + c0, m = c1 - c0 + 1; long a = BitConverter.ToUInt32(h, (int)offs + first * 4), z = BitConverter.ToUInt32(h, (int)offs + (first + m - 1) * 4) + (long)BitConverter.ToUInt32(h, (int)lens + (first + m - 1) * 4);
      bool run = true; for (int i = 1; i < m; i++) if (BitConverter.ToUInt32(h, (int)offs + (first + i) * 4) < BitConverter.ToUInt32(h, (int)offs + (first + i - 1) * 4)) run = false; if (!run || z - a > 60000000) throw new Exception("tiles are not stored in order");
      var d = Range(url, a, z - a); lock (this) Bytes += d.Length;
      for (int i = 0; i < m; i++) Tile(d, (int)(BitConverter.ToUInt32(h, (int)offs + (first + i) * 4) - a), (int)BitConverter.ToUInt32(h, (int)lens + (first + i) * 4), j[0], tx + (c0 + i) * 256.0, ty - j[1] * 256.0);
    });
  }
  void Tile(byte[] d, int at, int len, int band, double x, double y) {
    const int S = 512; var raw = new byte[S * S * 4]; using (var z = new DeflateStream(new MemoryStream(d, at + 2, len - 2), CompressionMode.Decompress)) { int g = 0, k; while (g < raw.Length && (k = z.Read(raw, g, raw.Length - g)) > 0) g += k; }
    var v = new float[S * S]; var w = new byte[4];
    for (int r = 0; r < S; r++) { int b = r * S * 4; for (int i = 1; i < S * 4; i++) raw[b + i] += raw[b + i - 1]; for (int i = 0; i < S; i++) { w[3] = raw[b + i]; w[2] = raw[b + S + i]; w[1] = raw[b + 2 * S + i]; w[0] = raw[b + 3 * S + i]; v[r * S + i] = BitConverter.ToSingle(w, 0); } }
    int ox = (int)Math.Round(x - X0), oy = (int)Math.Round(Y1 - y);
    for (int r = 0; r < S / 2; r++) for (int i = 0; i < S / 2; i++) { int X = ox + i, Y = oy + r; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; float s = 0; bool ok = true; for (int k = 0; k < 4; k++) { float q = v[(r * 2 + k / 2) * S + i * 2 + k % 2]; if (q < 0 || float.IsNaN(q)) ok = false; s += q; } if (!ok) continue; s /= 4; if (band == 1) Height[Y * W + X] = (ushort)Math.Min(65000, s * 100); else Presence[Y * W + X] = (byte)Math.Min(100, s * 100); }
  }
  public void Save(string f) { using (var s = new BinaryWriter(File.Create(f))) { s.Write(X0); s.Write(Y1); s.Write(W); s.Write(H); var b = new byte[Height.Length * 2]; Buffer.BlockCopy(Height, 0, b, 0, b.Length); s.Write(b); s.Write(Presence); } }
  public static HeightRaster Open(string f) { using (var s = new BinaryReader(File.OpenRead(f))) { double x = s.ReadDouble(), y = s.ReadDouble(); int w = s.ReadInt32(), h = s.ReadInt32(); var r = new HeightRaster(x, y - h, x + w, y); Buffer.BlockCopy(s.ReadBytes(w * h * 2), 0, r.Height, 0, w * h * 2); r.Presence = s.ReadBytes(w * h); return r; } }

  // ring: UTM x,y pairs, optionally shifted by dx,dy. Returns { cells, share with a building present, mean, median, p75, p90, sd, share with data }
  public double[] Measure(double[] ring, double dx, double dy) {
    int n = ring.Length / 2; double ax = 1e18, bx = -1e18, ay = 1e18, by = -1e18; for (int i = 0; i < n; i++) { ax = Math.Min(ax, ring[2 * i]); bx = Math.Max(bx, ring[2 * i]); ay = Math.Min(ay, ring[2 * i + 1]); by = Math.Max(by, ring[2 * i + 1]); }
    var l = new List<double>(); int cells = 0, there = 0, data = 0;
    for (int Y = (int)(Y1 - by - dy); Y <= (int)(Y1 - ay - dy); Y++) for (int X = (int)(ax + dx - X0); X <= (int)(bx + dx - X0); X++) {
      double px = X0 + X + .5 - dx, py = Y1 - Y - .5 - dy; bool inside = false; for (int i = 0, j = n - 1; i < n; j = i++) { double yi = ring[2 * i + 1], yj = ring[2 * j + 1]; if (yi > py != yj > py && px < (ring[2 * j] - ring[2 * i]) * (py - yi) / (yj - yi) + ring[2 * i]) inside = !inside; }
      if (!inside) continue; cells++; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; int k = Y * W + X; if (Height[k] == ushort.MaxValue) continue; data++; if (Presence[k] >= 50) { there++; l.Add(Height[k] / 100.0); }
    }
    if (l.Count == 0) return new double[] { cells, 0, 0, 0, 0, 0, 0, cells == 0 ? 0 : (double)data / cells };
    l.Sort(); double m = 0, v = 0; foreach (var q in l) m += q; m /= l.Count; foreach (var q in l) v += (q - m) * (q - m); Func<double, double> P = t => l[(int)Math.Min(l.Count - 1, t * l.Count)];
    return new[] { cells, (double)there / cells, m, P(.5), P(.75), P(.9), Math.Sqrt(v / l.Count), (double)data / cells };
  }
}