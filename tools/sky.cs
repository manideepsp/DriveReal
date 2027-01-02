// Reads Radiance .hdr sky pictures and turns them into small JPEGs for the game. Used by build-sky.ps1.
using System; using System.Drawing; using System.Drawing.Imaging; using System.IO; using System.Runtime.InteropServices; using System.Text;
public class Sky {
  public int W, H; public float[] P; // red, green, blue from the top left
  public double SunAz, SunUp, SunShare; public double[] Mean = new double[3], Rim = new double[3], Top = new double[3];
  public static Sky Load(string file) {
    byte[] b = File.ReadAllBytes(file); int i = 0; Func<string> line = () => { int s = i; while (b[i] != 10) i++; return Encoding.ASCII.GetString(b, s, i++ - s); };
    if (!line().StartsWith("#?")) throw new Exception("not an .hdr file"); while (line() != "") { } string[] q = line().Split(' '); if (q[0] != "-Y" || q[2] != "+X") throw new Exception("unexpected direction"); Sky k = new Sky(); k.H = int.Parse(q[1]); k.W = int.Parse(q[3]); k.P = new float[k.W * k.H * 3]; byte[] r = new byte[k.W * 4];
    for (int y = 0; y < k.H; y++) {
      if (b[i] != 2 || b[i + 1] != 2 || (b[i + 2] << 8 | b[i + 3]) != k.W) throw new Exception("old packing"); i += 4;
      for (int c = 0; c < 4; c++) { int x = 0; while (x < k.W) { int n = b[i++]; if (n > 128) { n -= 128; if (x + n > k.W) throw new Exception("bad run"); byte v = b[i++]; while (n-- > 0) r[c * k.W + x++] = v; } else { if (n == 0 || x + n > k.W) throw new Exception("bad run"); while (n-- > 0) r[c * k.W + x++] = b[i++]; } } }
      for (int x = 0; x < k.W; x++) { int e = r[3 * k.W + x]; float f = e == 0 ? 0 : (float)Math.Pow(2, e - 136); for (int c = 0; c < 3; c++) k.P[(y * k.W + x) * 3 + c] = r[c * k.W + x] * f; }
    }
    k.Measure(); return k;
  }
  float L(int x, int y) { int i = (y * W + x) * 3; return P[i] * .2126f + P[i + 1] * .7152f + P[i + 2] * .0722f; }
  // Where the sun is (degrees), what share of all light it gives, and the colour of the sky without it: mean, near the horizon, overhead
  void Measure() {
    float top = 0; for (int y = 0; y < H / 2; y++) for (int x = 0; x < W; x++) top = Math.Max(top, L(x, y)); double sx = 0, sy = 0, sz = 0;
    for (int y = 0; y < H / 2; y++) for (int x = 0; x < W; x++) { float l = L(x, y); if (l < top * .5) continue; double up = Math.PI * (.5 - (y + .5) / H), a = 2 * Math.PI * (x + .5) / W, w = l * Math.Cos(up); sx += w * Math.Cos(up) * Math.Cos(a); sz += w * Math.Cos(up) * Math.Sin(a); sy += w * Math.Sin(up); }
    SunAz = Math.Atan2(sz, sx) * 180 / Math.PI; SunUp = Math.Atan2(sy, Math.Sqrt(sx * sx + sz * sz)) * 180 / Math.PI; double all = 0, sun = 0, mw = 0, rw = 0, tw = 0;
    for (int y = 0; y < H / 2; y++) { double up = Math.PI * (.5 - (y + .5) / H), cu = Math.Cos(up), su = Math.Sin(up); for (int x = 0; x < W; x++) { double a = 2 * Math.PI * (x + .5) / W - SunAz * Math.PI / 180, dot = su * Math.Sin(SunUp * Math.PI / 180) + cu * Math.Cos(SunUp * Math.PI / 180) * Math.Cos(a), l = L(x, y) * cu * su; all += l; if (dot > .9945) { sun += l; continue; } int i = (y * W + x) * 3; mw += cu * su; for (int c = 0; c < 3; c++) Mean[c] += P[i + c] * cu * su; if (up < .07) { rw += cu; for (int c = 0; c < 3; c++) Rim[c] += P[i + c] * cu; } if (up > 1) { tw += cu; for (int c = 0; c < 3; c++) Top[c] += P[i + c] * cu; } } }
    for (int c = 0; c < 3; c++) { Mean[c] /= mw; Rim[c] /= rw; Top[c] /= tw; } SunShare = sun / all;
  }
  // Takes out a broad glow, such as the moon's in a night sky: every patch gets the brightness of the darkest patch in its row. Stars stay
  public void Flatten() {
    int gw = 48, gh = 24; double[] m = new double[gw * gh], lo = new double[gh]; int bw = W / gw, bh = H / 2 / gh; for (int j = 0; j < gh; j++) { lo[j] = 1e9; for (int i = 0; i < gw; i++) { var v = new System.Collections.Generic.List<float>(); for (int y = j * bh; y < (j + 1) * bh; y += 3) for (int x = i * bw; x < (i + 1) * bw; x += 3) v.Add(L(x, y)); v.Sort(); m[j * gw + i] = Math.Max(1e-6, v[v.Count / 2]); lo[j] = Math.Min(lo[j], m[j * gw + i]); } }
    for (int y = 0; y < H / 2; y++) { double gy = Math.Max(0, Math.Min(gh - 1.001, (y + .5) / bh - .5)); int j = (int)gy; double fy = gy - j; for (int x = 0; x < W; x++) { double gx = (x + .5) / bw - .5; if (gx < 0) gx += gw; int i = (int)gx % gw, i1 = (i + 1) % gw; double fx = gx - Math.Floor(gx), b = (m[j * gw + i] * (1 - fx) + m[j * gw + i1] * fx) * (1 - fy) + (m[(j + 1) * gw + i] * (1 - fx) + m[(j + 1) * gw + i1] * fx) * fy, t = lo[j] * (1 - fy) + lo[j + 1] * fy; float k = (float)Math.Min(1, t / b); for (int c = 0; c < 3; c++) P[(y * W + x) * 3 + c] *= k; } }
    { int s = (int)(SunAz / 360 * W); float[] q = (float[])P.Clone(); for (int y = 0; y < H / 2; y++) for (int k = -W / 10; k < W / 10; k++) { double f = Math.Min(1, (1 - Math.Abs(k) / (W / 10.0)) * 2.5); int a = ((s + k) % W + W) % W, b = (a + W / 2) % W; for (int c = 0; c < 3; c++) P[(y * W + a) * 3 + c] = (float)(q[(y * W + a) * 3 + c] * (1 - f) + q[(y * W + b) * 3 + c] * f); } } // the moon itself: covered with the sky opposite
    Array.Clear(Mean, 0, 3); Array.Clear(Rim, 0, 3); Array.Clear(Top, 0, 3); double az = SunAz; Measure(); SunAz = az;
  }
  // The upper half as a JPEG: value = (colour * gain / range) ^ (1 / 2.2), turned so that the sun stands at azimuth az, and raised near the rim of the picture by nothing. Returns the share of points cut off at the top.
  public double Save(string file, int w, double gain, double range, double az, int quality) {
    int h = w / 4; Bitmap m = new Bitmap(w, h, PixelFormat.Format24bppRgb); BitmapData d = m.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, m.PixelFormat); byte[] o = new byte[d.Stride * h]; double cut = 0; Random rnd = new Random(1); double shift = (SunAz - az) / 360 * W; int step = W / w; if (step < 1) throw new Exception("picture too small");
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { double over = 0; for (int c = 0; c < 3; c++) { double s = 0; for (int j = 0; j < step; j++) for (int k = 0; k < step; k++) { double fx = x * step + k + shift, f = fx - Math.Floor(fx); int x0 = (((int)Math.Floor(fx)) % W + W) % W, x1 = (x0 + 1) % W, yy = y * step + j; s += Math.Min(P[(yy * W + x0) * 3 + c] * (1 - f) + P[(yy * W + x1) * 3 + c] * f, range / gain * 2); } s = s / (step * step) * gain / range; if (s > 1) { s = 1; over = 1; } o[y * d.Stride + x * 3 + 2 - c] = (byte)Math.Max(0, Math.Min(255, Math.Pow(s, 1 / 2.2) * 255 + rnd.NextDouble())); } cut += over; }
    Marshal.Copy(o, 0, d.Scan0, o.Length); m.UnlockBits(d); ImageCodecInfo jpg = null; foreach (ImageCodecInfo e in ImageCodecInfo.GetImageEncoders()) if (e.MimeType == "image/jpeg") jpg = e; EncoderParameters p = new EncoderParameters(1); p.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, (long)quality); m.Save(file, jpg, p); m.Dispose(); return cut / (w * h);
  }
}
