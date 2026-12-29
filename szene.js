/* Neujahrsgruß 2027: Foto wird Nacht, Feuerwerk, funkelnde Jahreszahl.
   Alles rechnet in Fotokoordinaten (2212 x 1659, y nach unten). */
(function () {
  'use strict';

  const FOTO_B = 2212, FOTO_H = 1659, HORIZONT = 552, KOPF = 275, PAAR_X = 1195;
  const RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LICHTER = 7;

  /* Drehbuch in Sekunden nach dem Tippen */
  const NACHT_DAUER = 9.5, JAHR_START = 19.5, JAHR_BURST = 20.8, GRUSS = 24.5;
  const SALVEN = [7.6, 9.4, 10.9, 12.0, 12.4, 13.6, 14.3, 14.5, 15.6, 16.2, 16.9, 17.2, 17.5];

  const $ = id => document.getElementById(id);
  const canvas = $('szene'), body = document.body;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wahl = a => a[Math.floor(Math.random() * a.length)];
  const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
  const weich = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) { body.dataset.phase = 'bild'; return; }

  /* ---------- Shader ---------- */
  const KOPFZEILE = '#version 300 es\nprecision highp float;\n';
  const PUNKT_FS = KOPFZEILE + `
    in vec3 c; out vec4 o;
    void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard;
      o=vec4(c*(exp(-r*3.6)-.027),1.); }`;
  const SICHT = `uniform vec4 uSicht; uniform float uPx;
    vec4 klip(vec2 p){ vec2 q=(p-uSicht.xy)/uSicht.zw*2.-1.; return vec4(q.x,-q.y,0.,1.); }
    float h1(float n){ return fract(sin(n*127.1)*43758.5453); }`;

  const STERN_VS = KOPFZEILE + SICHT + `
    layout(location=0) in vec4 a;            // Richtung.xy, Zufall, Schweif 0..1
    uniform vec2 uO; uniform float t,uLeben,uR,uK,uG,uL,uGr,uGlitzer,uHell; uniform vec3 uC1,uC2; out vec3 c;
    void main(){
      float tt=t-a.w*uL; gl_PointSize=1.; c=vec3(0.); gl_Position=vec4(9.,9.,0.,1.);
      float ende=uLeben*(.72+.28*a.z);
      if(tt<0.||t>ende+.1) return;
      float e=1.-exp(-uK*tt);
      vec2 p=uO+a.xy*uR*e+vec2(0.,uG*(tt-e/uK));
      float x=clamp(t/ende,0.,1.);
      float hell=pow(1.-x,1.25)*pow(1.-a.w,1.7);
      float blink=step(.45,h1(floor(t*16.+a.z*9.)+a.z*77.))*2.2;
      hell*=mix(1.,blink,uGlitzer*smoothstep(.3,.55,x));
      vec3 f=mix(uC1,uC2,smoothstep(.25,.8,x+a.w*.25));
      f=mix(vec3(1.,.93,.8)*1.5,f,smoothstep(0.,.28,t));
      c=f*hell*uHell; gl_Position=klip(p); gl_PointSize=uPx*uGr*(1.-.55*a.w)*(1.-.35*x);
    }`;

  const RAKETE_VS = KOPFZEILE + SICHT + `
    layout(location=0) in vec4 a; uniform vec2 uVon,uNach; uniform float t,uT; out vec3 c;
    void main(){
      float tt=t-a.w*.62; gl_PointSize=1.; c=vec3(0.); gl_Position=vec4(9.,9.,0.,1.);
      if(tt<0.||tt>uT) return;
      float s=tt/uT; vec2 p=mix(uVon,uNach,1.-(1.-s)*(1.-s));
      p.x+=sin(s*7.+uVon.x)*5.*(1.-s);
      p+=vec2(a.x*9.*a.w,18.*a.w*a.w+a.y*5.*a.w);
      float f=pow(1.-a.w,2.)*(.5+.8*h1(floor(t*24.)+a.z*50.));
      c=vec3(1.,.42,.09)*f*.8; gl_Position=klip(p); gl_PointSize=uPx*(a.w<.02?3.6:2.1);
    }`;

  const JAHR_VS = KOPFZEILE + SICHT + `
    layout(location=0) in vec2 z; layout(location=1) in vec4 s;  // Ziel, (Zufall, Zufall, Art, Ziffer)
    uniform vec2 uMitte,uOrt[4]; uniform float t,uBr,uAR; out vec3 c;
    void main(){
      vec2 ziel=uMitte+(z-vec2(.5,.5*uAR))*uBr; float k=uBr/1000.;
      vec3 gold=vec3(1.,.40,.055), weiss=vec3(1.,.66,.26);
      if(s.z<.5){
        float w=s.y*6.2832, e=1.-exp(-3.2*t);
        vec2 b=uOrt[int(s.w+.5)]+vec2(cos(w),sin(w))*(.12+.88*sqrt(s.x))*230.*k*e+vec2(0.,26.*t*t*k);
        float q=smoothstep(0.,1.,(t-.35-s.x*1.1)/1.7); q=q*q*(3.-2.*q);
        vec2 p=mix(b,ziel,q)+vec2(sin(t*2.1+s.y*60.),cos(t*1.7+s.x*60.))*1.1*k;
        float f=pow(.5+.5*sin(t*(2.5+6.*s.x)+s.y*90.),9.);
        float lauf=exp(-pow((z.x+z.y*.35-fract(t*.13)*2.+.35)*8.,2.));
        float hell=mix(.42,s.z<.1?.075:.24,q)+f*.62+lauf*.32*q;
        c=mix(gold,weiss,clamp(f+lauf*.7+(1.-q)*.4,0.,1.))*hell*min(1.,t*7.);
        gl_Position=klip(p); gl_PointSize=uPx*(2.0+1.9*f)*clamp(sqrt(k)*1.05,.8,1.5);
      } else {
        float r=.28+.4*s.x, y=fract(t*r+s.y);
        vec2 p=ziel+vec2((s.x-.5)*70.*y,20.*y+150.*y*y)*k;
        float hell=(1.-y)*(1.-y)*smoothstep(2.4,4.,t)*(.25+.9*step(.5,h1(floor(t*14.)+s.x*99.)));
        c=gold*hell*.8; gl_Position=klip(p); gl_PointSize=uPx*1.7;
      }
    }`;

  const VOLL_VS = KOPFZEILE + `out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const WEICH_FS = KOPFZEILE + `in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uD;
    void main(){ vec3 s=texture(uT,v).rgb*.227;
      s+=(texture(uT,v+uD*1.385).rgb+texture(uT,v-uD*1.385).rgb)*.316;
      s+=(texture(uT,v+uD*3.231).rgb+texture(uT,v-uD*3.231).rgb)*.0703;
      o=vec4(s,1.); }`;

  const BILD_FS = KOPFZEILE + `
    in vec2 v; out vec4 o;
    uniform sampler2D uFoto,uMaske,uHimmel,uFw,uB1,uB2;
    uniform vec4 uSicht; uniform vec2 uAufl; uniform float uN,uZeit;
    uniform vec2 uLP[${LICHTER}]; uniform vec3 uLC[${LICHTER}];
    const vec2 F=vec2(${FOTO_B}.,${FOTO_H}.); const float H=${HORIZONT}.;
    vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
    float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float rausch(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    vec2 schirm(vec2 p){ vec2 q=(p-uSicht.xy)/uSicht.zw; return vec2(q.x,1.-q.y); }
    float sterne(vec2 p,float zelle,float dichte){
      vec2 g=p/zelle,i=floor(g); float r=h2(i); if(r>dichte) return 0.;
      vec2 m=vec2(h2(i+7.3),h2(i+3.1))*.7+.15; float px=uSicht.z/uAufl.x;
      float d=length(g-i-m)*zelle/px, gr=.62+.75*h2(i+1.7)*h2(i+9.9);
      float funk=.72+.28*sin(uZeit*(1.+3.*h2(i+5.5))+r*400.);
      return exp(-d*d/(gr*gr*max(1.,uAufl.y/900.)))*funk*(.25+.9*h2(i+2.2));
    }
    void main(){
      vec2 s=vec2(v.x,1.-v.y), p=uSicht.xy+s*uSicht.zw, uv=p/F;
      float hoch=clamp((H-p.y)/1400.,0.,1.);

      // --- Himmel ---
      vec3 tag=lin(texture(uHimmel,vec2(uv.x,(p.y+1100.)/1700.)).rgb);
      float wolke=smoothstep(.22,.75,tag.r)*step(-1099.,p.y);
      float n=uN*1.25-.25*(1.-hoch)*(1.-uN);
      float w1=smoothstep(.02,.5,n), w2=smoothstep(.42,1.,n);
      vec3 daemm=mix(vec3(1.,.40,.13),vec3(.62,.20,.26),smoothstep(0.,.16,hoch));
      daemm=mix(daemm,vec3(.09,.09,.30),smoothstep(.10,.55,hoch))+wolke*vec3(.55,.16,.12)*.55;
      vec3 nacht=mix(vec3(.010,.017,.062),vec3(.0010,.0018,.0105),pow(hoch,.5));
      nacht+=vec3(.040,.014,.022)*exp(-hoch*18.)+wolke*vec3(.004,.005,.013);
      vec3 himmel=mix(mix(tag,daemm,w1),nacht,w2);
      float st=0.;
      if(w2>0.&&p.y<H){ st=sterne(p,105.,.32)*.8+sterne(p+500.,30.,.22)*.11;
        himmel+=vec3(.80,.88,1.)*st*w2*w2*(1.-.8*wolke)*smoothstep(0.,.14,hoch); }

      // --- Vordergrund ---
      vec3 m=texture(uMaske,uv).rgb;                    // r: Vordergrund, g: Wasser, b: Paar
      if(p.y<0.) m=vec3(0.);
      vec3 f=texture(uFoto,uv).rgb; float tiefe=max(p.y-H,0.);
      if(m.g>.01){
        float a=.7+tiefe*.0085;
        vec2 q=p+a*vec2(1.5*sin(p.y*.085-uZeit*1.25+2.*sin(p.x*.011)),.8*sin(p.x*.03+uZeit*.9+p.y*.045));
        f=mix(f,texture(uFoto,q/F).rgb,m.g*texture(uMaske,q/F).g);
      }
      f=lin(f); float hell=dot(f,vec3(.25,.6,.15));
      vec3 nf=mix(vec3(hell),f,.78)*vec3(.050,.066,.135)*(1.+1.35*m.b);
      vec3 vg=mix(mix(f,f*vec3(.80,.42,.34)+f*f*vec3(.10,.03,0.),w1),nf,w2);

      // Licht im Haus
      float h=0.; h+=exp(-dot((p-vec2(2003.,551.))*vec2(1.,1.5),(p-vec2(2003.,551.))*vec2(1.,1.5))/260.);
      h+=.8*exp(-dot(p-vec2(2061.,554.),p-vec2(2061.,554.))/70.)+.16*exp(-dot(p-vec2(2010.,560.),p-vec2(2010.,560.))/3200.);
      vg+=vec3(1.,.42,.10)*h*(.12+1.6*hell)*smoothstep(.55,.9,w2);

      // Feuerwerkslicht auf Paar, Felsen, Bäume und Wolken
      vec3 schein=vec3(0.), l=vec3(0.), kante=vec3(0.);
      vec2 e=vec2(16.)/F; float mb=textureLod(uMaske,uv,4.).b;
      vec2 norm=vec2(textureLod(uMaske,uv-vec2(e.x,0.),4.).b-textureLod(uMaske,uv+vec2(e.x,0.),4.).b,
                     textureLod(uMaske,uv-vec2(0.,e.y),4.).b-textureLod(uMaske,uv+vec2(0.,e.y),4.).b);
      norm/=max(length(norm),.12);
      for(int i=0;i<${LICHTER};i++){
        vec2 d=uLP[i]-p; float a=length(d);
        schein+=uLC[i]*(.075*exp(-a*a/36000.)+.022*exp(-a/260.)+wolke*.07*exp(-a/480.));
        float ab=1./(1.+a*a/420000.);
        l+=uLC[i]*ab; kante+=uLC[i]*ab*max(dot(norm,d/max(a,1.)),0.);
      }
      vg+=f*l*mix(.42,.80,m.b);
      vg+=kante*m.b*pow(clamp(1.-mb,0.,1.),1.3)*(.24+2.6*hell);

      // Spiegelung im Meer
      vec3 zusatz=vec3(0.);
      if(m.g>.01){
        float r1=rausch(vec2(p.x*.02,p.y*.11)+vec2(uZeit*.35,-uZeit*.8))-.5, r2=rausch(vec2(p.x*.05,p.y*.3)-uZeit*.7)-.5;
        vec3 sp=vec3(0.);
        for(int i=0;i<5;i++){ float j=float(i)/4.;
          vec2 q=vec2(p.x+(r1*70.+r2*34.)*(.25+tiefe/420.),H-tiefe*(1.1+1.5*j)-20.-60.*j);
          vec2 u=schirm(q); sp+=(texture(uB1,u).rgb*2.2+texture(uB2,u).rgb*2.6)*step(u.y,1.);
        }
        float w=smoothstep(-.28,.42,r1+r2*.8);
        zusatz+=sp/5.*(.25+1.5*w)*(.35+1.1*sqrt(hell))*mix(1.25,.5,clamp(tiefe/800.,0.,1.))*m.g;
        zusatz+=vec3(.010,.016,.040)*w2*w*m.g;
      }

      vec2 u=vec2(v);
      vec3 fw=texture(uFw,u).rgb*4.6+texture(uB1,u).rgb*2.4+texture(uB2,u).rgb*1.2;
      vec3 b=mix(himmel,vg,m.r);
      vec3 z=(fw+schein)*(1.-m.r)+zusatz+texture(uB2,u).rgb*.10*m.r;
      b=1.-(1.-clamp(b,0.,1.))*exp(-z);
      vec2 r=s-.5; b*=1.-w2*.45*dot(r,r);
      vec3 aus=pow(max(b,0.),vec3(1./2.2));
      aus+=(h2(gl_FragCoord.xy+fract(uZeit)*61.)-.5)*(1.6/255.);
      o=vec4(aus,1.);
    }`;

  function programm(vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([typ, src]) => {
      const s = gl.createShader(typ); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }

  let P;
  try {
    P = { stern: programm(STERN_VS, PUNKT_FS), rakete: programm(RAKETE_VS, PUNKT_FS), jahr: programm(JAHR_VS, PUNKT_FS), weich: programm(VOLL_VS, WEICH_FS), bild: programm(VOLL_VS, BILD_FS) };
  } catch (e) { console.error(e); body.dataset.phase = 'bild'; return; }

  /* ---------- Formen der Feuerwerkskörper ---------- */
  function form(richtungen, schweif) {
    const d = new Float32Array(richtungen.length * schweif * 4); let i = 0;
    for (const [x, y] of richtungen) { const z = Math.random(); for (let s = 0; s < schweif; s++) { d[i++] = x; d[i++] = y; d[i++] = z; d[i++] = s / schweif; } }
    return netz([[d, 4]], d.length / 4);
  }
  function netz(attribute, anzahl) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    attribute.forEach(([daten, n], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, daten, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null); return { vao, anzahl };
  }
  function kugel(n, von, bis) {
    const r = []; for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, w = i * 2.39996 + rnd(-0.12, 0.12), q = Math.sqrt(1 - y * y), v = rnd(von, bis);
      r.push([Math.cos(w) * q * v, y * v]);
    } return r;
  }
  function ring(n, neig, dreh) {
    const r = []; for (let i = 0; i < n; i++) { const w = i / n * 6.2832, x = Math.cos(w), y = Math.sin(w) * neig; r.push([x * Math.cos(dreh) - y * Math.sin(dreh), x * Math.sin(dreh) + y * Math.cos(dreh)]); }
    return r;
  }
  function herz(n) {
    const r = []; for (let i = 0; i < n; i++) { const w = i / n * 6.2832; r.push([16 * Math.pow(Math.sin(w), 3) / 17, -(13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)) / 17]); }
    return r;
  }
  function palme() { const r = []; for (let i = 0; i < 13; i++) { const w = i / 13 * 6.2832 + rnd(-0.1, 0.1), v = rnd(0.8, 1); r.push([Math.cos(w) * v, Math.sin(w) * v]); } return r; }

  const FORMEN = {
    kugel:  { netz: form(kugel(170, 0.93, 1), 14), leben: 2.5, k: 2.1, g: 95, schweif: 0.34, gr: 2.5, hell: 0.62 },
    doppel: { netz: form(kugel(120, 0.95, 1).concat(kugel(60, 0.46, 0.52)), 12), leben: 2.5, k: 2.2, g: 90, schweif: 0.28, gr: 2.6, hell: 0.62 },
    weide:  { netz: form(kugel(95, 0.55, 1), 30), leben: 4.4, k: 1.55, g: 125, schweif: 1.15, gr: 2.1, hell: 0.42, gold: true, glitzer: 0.6 },
    knister:{ netz: form(kugel(210, 0.3, 1), 5), leben: 3.0, k: 2.4, g: 70, schweif: 0.12, gr: 2.6, hell: 0.72, glitzer: 1 },
    ring:   { netz: form(ring(56, 0.36, -0.35).concat(kugel(80, 0.5, 0.56)), 10), leben: 2.4, k: 2.3, g: 85, schweif: 0.24, gr: 2.7, hell: 0.66 },
    palme:  { netz: form(palme(), 90), leben: 3.2, k: 1.8, g: 120, schweif: 0.95, gr: 3.7, hell: 0.26, gold: true },
    herz:   { netz: form(herz(76).concat(herz(76)), 8), leben: 2.9, k: 2.4, g: 45, schweif: 0.14, gr: 3.0, hell: 0.6, rot: true }
  };
  const raketenNetz = (() => { const r = [], n = 110, d = new Float32Array(n * 4); for (let i = 0; i < n; i++) { d.set([rnd(-1, 1), rnd(-1, 1), Math.random(), Math.pow(i / n, 1.2)], i * 4); } return netz([[d, 4]], n); })();

  const FARBEN = {
    gold: [1, 0.42, 0.07], jacke: [1, 0.17, 0.02], tuerkis: [0.01, 0.70, 0.62], rose: [1, 0.05, 0.20],
    violett: [0.36, 0.10, 1], weiss: [0.95, 0.82, 0.62], gruen: [0.08, 0.85, 0.16], blau: [0.04, 0.22, 1]
  };
  const PAARE = [['jacke', 'gold'], ['tuerkis', 'weiss'], ['rose', 'gold'], ['violett', 'rose'], ['tuerkis', 'blau'], ['gruen', 'gold'], ['weiss', 'violett'], ['gold', 'jacke'], ['rose', 'violett']];

  /* ---------- Jahreszahl als Funkenpunkte ---------- */
  let jahrNetz, jahrAR = 0.4, ziffernMitte = [0.12, 0.38, 0.62, 0.87];
  function baueJahr() {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    const schrift = '400px "Fraunces Ziffern",Georgia,serif', text = '2027', abstand = 14;
    x.font = schrift; const breiten = [...text].map(z => x.measureText(z).width);
    const gesamt = breiten.reduce((a, b) => a + b, 0) + abstand * 3;
    c.width = Math.ceil(gesamt) + 20; c.height = 480; x.font = schrift; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    const grenzen = []; let px = 10; breiten.forEach((b, i) => { x.fillText(text[i], px, 400); px += b + abstand; grenzen.push(px - abstand / 2); });
    const B = c.width, H = c.height, d = x.getImageData(0, 0, B, H).data, an = (i, j) => i >= 0 && j >= 0 && i < B && j < H && d[(j * B + i) * 4 + 3] > 127;
    let x0 = B, x1 = 0, y0 = H, y1 = 0; for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) if (an(i, j)) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
    const br = x1 - x0, ziel = [], extra = [];
    const dazu = (i, j, art) => { const z = grenzen.findIndex(g => i < g); ziel.push((i - x0) / br, (j - y0) / br); extra.push(Math.random(), Math.random(), art, z < 0 ? 3 : z); };
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (an(i, j) && !(an(i - 1, j) && an(i + 1, j) && an(i, j - 1) && an(i, j + 1)) && Math.random() < 0.62) dazu(i, j, 0.2);
    const s = 6; for (let j = y0; j <= y1; j += s) for (let i = x0; i <= x1; i += s) { const a = i + rnd(-3, 3), b = j + rnd(-3, 3); if (an(Math.round(a), Math.round(b))) { dazu(a, b, 0); if (Math.random() < 0.3) dazu(a, b, 1); } }
    jahrAR = (y1 - y0) / br;
    let links = x0; ziffernMitte = grenzen.map((g, i) => { const m = (links + Math.min(g, x1)) / 2; links = g; return (m - x0) / br; });
    jahrNetz = netz([[new Float32Array(ziel), 2], [new Float32Array(extra), 4]], ziel.length / 2);
  }

  /* ---------- Texturen und Puffer ---------- */
  function textur(bild, mip) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }
  const FEIN = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  function ziel(b, h, fein) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (fein && FEIN) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, b, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, b, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, w]) => gl.texParameteri(gl.TEXTURE_2D, k, w));
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, b, h };
  }
  const weg = z => { if (z) { gl.deleteTexture(z.t); gl.deleteFramebuffer(z.f); } };

  let B = 0, H = 0, dichte = 1, guete = 1, Z = {}, kamA, kamB, jahrMitte = [0, 0], jahrBreite = 900;
  function groesse() {
    const cb = innerWidth, ch = innerHeight; if (!cb || !ch) return;
    dichte = Math.min(devicePixelRatio || 1, 2); dichte *= Math.min(1, Math.sqrt(2.1e6 / (cb * ch * dichte * dichte))) * guete;
    B = canvas.width = Math.max(2, Math.round(cb * dichte)); H = canvas.height = Math.max(2, Math.round(ch * dichte));
    Object.values(Z).forEach(weg);
    const v = k => [Math.max(2, Math.round(B / k)), Math.max(2, Math.round(H / k))];
    Z = { fw: ziel(B, H), a1: ziel(...v(4), true), b1: ziel(...v(4), true), a2: ziel(...v(10), true), b2: ziel(...v(10), true) };
    // Kamera: am Tag das ganze Foto, nachts nach oben in den Himmel geschwenkt
    const ar = cb / ch, mitte = vb => klemm(PAAR_X, vb / 2, FOTO_B - vb / 2);
    const ha = Math.min(2164, FOTO_B / ar), hb = Math.min(2489, FOTO_B / ar);
    kamA = { x: mitte(ha * ar), o: ha < FOTO_H ? 0 : FOTO_H - ha, h: ha };
    kamB = { x: mitte(hb * ar), o: KOPF - 0.444 * hb, h: hb };
    const vb = hb * ar, oben = kamB.o + 0.075 * hb, unten = KOPF - 0.035 * hb;
    jahrBreite = Math.min(0.86 * vb, (unten - oben) / jahrAR);
    jahrMitte = [kamB.x, (oben + unten) / 2];
  }
  let kam = { x: 0, o: 0, b: 1, h: 1 };
  function kamera() {
    const e = RUHIG ? (T > 4 ? 1 : 0) : weich(0.8, NACHT_DAUER, T), ar = B / H;
    const h = kamA.h + (kamB.h - kamA.h) * e, o = kamA.o + (kamB.o - kamA.o) * e, x = kamA.x + (kamB.x - kamA.x) * e;
    kam = { x: x - h * ar / 2, o, b: h * ar, h };
  }

  /* ---------- Ablauf ---------- */
  let phase = 'laden', T = 0, uhr = 0, raketen = [], bursts = [], jahrT = -1, naechste = 0, salve = 0, ton = null, stumm = false, orte = [];
  const setze = p => { phase = p; body.dataset.phase = p; };
  const panVon = x => (x - kam.x) / kam.b * 2 - 1;

  function rakete(nx, ny, art, opt) {
    if (raketen.length + bursts.length > 15) return;
    const dauer = rnd(1.0, 1.3);
    raketen.push(Object.assign({ von: [nx + rnd(-90, 90), HORIZONT + 25], nach: [nx, ny], t: 0, T: dauer, art }, opt));
    if (ton) ton.rakete(panVon(nx), dauer, 0.5);
  }
  function burst(x, y, art, opt) {
    const f = FORMEN[art]; let paar = wahl(PAARE);
    if (f.gold) paar = ['gold', Math.random() < 0.5 ? 'jacke' : 'gold']; if (f.rot) paar = ['rose', 'jacke'];
    const skala = kamB.h > 2000 ? 0.86 : 1;
    const b = Object.assign({ x, y, art, t: 0, R: rnd(330, 480) * skala * (art === 'herz' ? 0.8 : 1), c1: FARBEN[paar[0]], c2: FARBEN[paar[1]], hell: 1 }, opt);
    bursts.push(b);
    if (ton) ton.knall(panVon(x), 0.55 * (b.laut || 1), art === 'knister' || art === 'weide');
  }
  function zufallsRakete() {
    const rand = 0.1 * kam.b, art = wahl(['kugel', 'kugel', 'doppel', 'weide', 'knister', 'ring', 'palme', 'kugel', 'herz']);
    let x = rnd(kam.x + rand, kam.x + kam.b - rand), y = rnd(kam.o + 0.12 * kam.h, Math.max(kam.o + 0.2 * kam.h, 330)), hell = 1;
    if (jahrT >= 0 || T > JAHR_START - 1.5) {          // Jahreszahl lesbar halten
      const frei = jahrBreite / 2 + 150, seite = kam.b / 2 - frei;
      if (seite > 130) x = jahrMitte[0] + (Math.random() < 0.5 ? -1 : 1) * rnd(frei, kam.b / 2 - 40);
      else { y = Math.random() < 0.7 ? rnd(jahrMitte[1] + jahrBreite * jahrAR / 2 + 130, 400) : kam.o + rnd(0, 60); hell = 0.7; }
    }
    rakete(x, y, art, { hell });
  }

  function schritt(dt) {
    uhr += dt;
    if (phase !== 'nacht' && phase !== 'jahr') return;
    const vorher = T; T += dt; kamera();
    const kreuzt = z => vorher < z && T >= z;
    while (salve < SALVEN.length && T >= SALVEN[salve]) {
      if (salve === 0) rakete(kam.x + kam.b * 0.27, kam.o + kam.h * 0.26, 'weide'); else zufallsRakete();
      salve++;
    }
    if (kreuzt(JAHR_START)) {
      orte = ziffernMitte.map((m, i) => [jahrMitte[0] + (m - 0.5) * jahrBreite, jahrMitte[1] + (i % 2 ? -18 : 18)]);
      orte.forEach(o => raketen.push({ von: [o[0] + rnd(-40, 40), HORIZONT + 25], nach: o, t: 0, T: JAHR_BURST - JAHR_START, art: null }));
      if (ton) orte.forEach(o => ton.rakete(panVon(o[0]), JAHR_BURST - JAHR_START, 0.45));
    }
    if (kreuzt(JAHR_BURST)) {
      jahrT = 0;
      if (ton) { orte.forEach((o, i) => ton.knall(panVon(o[0]), 0.5, i % 2 === 0, i * 0.05)); ton.funkeln(); }
      naechste = T + 4.2;
    }
    if (kreuzt(GRUSS)) setze('jahr');
    if (jahrT >= 0) {
      jahrT += dt;
      if (T >= naechste) { zufallsRakete(); const wild = T < 38; if (wild && Math.random() < 0.5) zufallsRakete(); naechste = T + (wild ? rnd(0.7, 1.4) : rnd(1.8, 3.8)); }
    }
    raketen = raketen.filter(r => { r.t += dt; if (!r.knall && r.t >= r.T) { r.knall = true; if (r.art) burst(r.nach[0], r.nach[1], r.art, { hell: r.hell || 1 }); } return r.t < r.T + 0.7; });
    bursts = bursts.filter(b => { b.t += dt; return b.t < FORMEN[b.art].leben + 0.2; });
  }

  /* ---------- Zeichnen ---------- */
  let tex = {};
  const leer = gl.createVertexArray();
  function mips(z) {   // sauber verkleinern, sonst bekommt das Leuchten Streifen
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, z.t); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  function weichzeichnen(q, h, z, k) {
    mips(q);
    gl.useProgram(P.weich.p); gl.bindVertexArray(leer); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(P.weich.u.uT, 0);
    const lauf = (src, dst, x, y) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.b, dst.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(P.weich.u.uD, x / dst.b, y / dst.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    lauf(q, h, 1, 0); lauf(h, z, 0, 1); k.forEach(w => { lauf(z, h, w, 0); lauf(h, z, 0, w); });
  }
  function zeichne() {
    if (!B) return; kamera();
    const px = dichte * klemm(Math.min(innerWidth, innerHeight * 1.2) / 620, 0.95, 1.7);
    const sicht = p => { gl.useProgram(p.p); gl.uniform4f(p.u.uSicht, kam.x, kam.o, kam.b, kam.h); if (p.u.uPx) gl.uniform1f(p.u.uPx, px); };

    gl.bindFramebuffer(gl.FRAMEBUFFER, Z.fw.f); gl.viewport(0, 0, B, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (raketen.length) {
      sicht(P.rakete); gl.bindVertexArray(raketenNetz.vao);
      raketen.forEach(r => { const u = P.rakete.u; gl.uniform2fv(u.uVon, r.von); gl.uniform2fv(u.uNach, r.nach); gl.uniform1f(u.t, r.t); gl.uniform1f(u.uT, r.T); gl.drawArrays(gl.POINTS, 0, raketenNetz.anzahl); });
    }
    if (bursts.length) {
      sicht(P.stern); const u = P.stern.u;
      bursts.forEach(b => {
        const f = FORMEN[b.art]; gl.bindVertexArray(f.netz.vao);
        gl.uniform2f(u.uO, b.x, b.y); gl.uniform1f(u.t, b.t); gl.uniform1f(u.uLeben, f.leben); gl.uniform1f(u.uR, b.R); gl.uniform1f(u.uK, f.k); gl.uniform1f(u.uG, f.g);
        gl.uniform1f(u.uL, f.schweif); gl.uniform1f(u.uGr, f.gr); gl.uniform1f(u.uGlitzer, f.glitzer || 0); gl.uniform1f(u.uHell, f.hell * b.hell);
        gl.uniform3fv(u.uC1, b.c1); gl.uniform3fv(u.uC2, b.c2); gl.drawArrays(gl.POINTS, 0, f.netz.anzahl);
      });
    }
    if (jahrT >= 0 && jahrNetz) {
      sicht(P.jahr); const u = P.jahr.u; gl.bindVertexArray(jahrNetz.vao);
      gl.uniform2fv(u.uMitte, jahrMitte); gl.uniform2fv(u.uOrt, orte.flat()); gl.uniform1f(u.t, jahrT); gl.uniform1f(u.uBr, jahrBreite); gl.uniform1f(u.uAR, jahrAR);
      gl.drawArrays(gl.POINTS, 0, jahrNetz.anzahl);
    }
    gl.disable(gl.BLEND);
    weichzeichnen(Z.fw, Z.a1, Z.b1, [1.3]); weichzeichnen(Z.b1, Z.a2, Z.b2, [1.1, 1.5, 2, 2.6]);

    // Lichtquellen für die Beleuchtung sammeln
    const lp = new Float32Array(LICHTER * 2), lc = new Float32Array(LICHTER * 3); let n = 0;
    const licht = (x, y, c, k) => { if (n < LICHTER && k > 0.004) { lp.set([x, y], n * 2); lc.set([c[0] * k, c[1] * k, c[2] * k], n * 3); n++; } };
    if (jahrT >= 0) licht(jahrMitte[0], jahrMitte[1], [1, 0.50, 0.16], weich(0, 1.2, jahrT) * (0.36 + 0.85 * Math.exp(-jahrT / 1.1) + 0.03 * Math.sin(jahrT * 9) + 0.02 * Math.sin(jahrT * 23)));
    const blitz = RUHIG ? 0.45 : 1;
    [...bursts].sort((a, b) => a.t - b.t).forEach(b => licht(b.x, b.y, b.c1, b.hell * blitz * Math.min(1, b.t * 22) * (1.15 * Math.exp(-b.t / 0.32) + 0.55 * Math.exp(-b.t / 1.1))));

    const u = P.bild.u; sicht(P.bild); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, B, H); gl.bindVertexArray(leer);
    [['uFoto', tex.foto], ['uMaske', tex.maske], ['uHimmel', tex.himmel], ['uFw', Z.fw.t], ['uB1', Z.b1.t], ['uB2', Z.b2.t]].forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], i); });
    gl.uniform2f(u.uAufl, B, H); gl.uniform1f(u.uN, klemm(T / NACHT_DAUER, 0, 1)); gl.uniform1f(u.uZeit, uhr % 3600);
    gl.uniform2fv(u.uLP, lp); gl.uniform3fv(u.uLC, lc);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let letzte = 0, traege = 0, lauf = true;
  function bild(jetzt) {
    if (!lauf) return;
    const roh = (jetzt - letzte) / 1000, dt = klemm(roh, 0, 0.1); letzte = jetzt;
    // Auf langsamen Geräten Auflösung senken statt zu ruckeln
    traege = traege * 0.95 + (roh < 0.5 ? roh : 0.016) * 0.05;
    if (traege > 0.03 && guete > 0.5 && phase !== 'laden') { guete *= 0.8; traege = 0.016; groesse(); }
    schritt(dt); zeichne(); requestAnimationFrame(bild);
  }

  function starte() {
    T = 0; raketen = []; bursts = []; jahrT = -1; salve = 0; naechste = 0; setze('nacht');
  }
  function tonAn() {
    if (ton) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { $('ton').hidden = true; return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* nur neuere iPhones */ }
    try { ton = window.baueTon(new AC()); ton.ctx.resume(); ton.meer(); } catch (e) { console.warn(e); ton = null; }
  }
  $('los').addEventListener('click', () => { tonAn(); starte(); });
  $('nochmal').addEventListener('click', starte);
  $('ton').addEventListener('click', () => {
    stumm = !stumm; $('ton').setAttribute('aria-pressed', String(!stumm));
    if (ton) ton.summe.gain.setTargetAtTime(stumm ? 0 : 1, ton.ctx.currentTime, 0.05);
  });
  // In den Himmel tippen zündet eine eigene Rakete
  canvas.addEventListener('pointerdown', e => {
    if ((phase !== 'nacht' && phase !== 'jahr') || T < 5) return;
    const x = kam.x + e.clientX / innerWidth * kam.b, y = kam.o + e.clientY / innerHeight * kam.h;
    rakete(x, Math.min(y, 420), wahl(['kugel', 'doppel', 'weide', 'knister', 'ring', 'palme', 'herz']));
  });
  document.addEventListener('visibilitychange', () => {
    lauf = !document.hidden;
    if (ton) document.hidden ? ton.ctx.suspend() : ton.ctx.resume();
    if (lauf) { letzte = performance.now(); requestAnimationFrame(bild); }
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lauf = false; body.dataset.phase = 'bild'; });
  let warte; addEventListener('resize', () => { clearTimeout(warte); warte = setTimeout(() => { groesse(); if (orte.length) orte = ziffernMitte.map(m => [jahrMitte[0] + (m - 0.5) * jahrBreite, jahrMitte[1]]); }, 80); });

  const lade = src => new Promise((ok, nein) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nein(new Error(src)); i.src = src; });
  Promise.all([lade('assets/fg.jpg'), lade('assets/mask.png'), lade('assets/sky.jpg'), document.fonts ? document.fonts.load('400px "Fraunces Ziffern"', '2027').catch(() => 0) : 0]).then(([f, m, h]) => {
    tex = { foto: textur(f), maske: textur(m, true), himmel: textur(h) };
    baueJahr(); groesse(); setze('tag'); letzte = performance.now(); requestAnimationFrame(bild);
  }).catch(e => { console.error(e); body.dataset.phase = 'bild'; });

  // Für Vorschaubilder: Szene um s Sekunden vorspulen
  window.vorspulen = s => { for (let i = 0; i < s * 60; i++) schritt(1 / 60); zeichne(); };
})();
