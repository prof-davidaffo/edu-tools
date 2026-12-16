// Funzioni aggiuntive, mantenute indipendenti dall'inizializzazione degli strumenti esistenti.
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const theme = $('theme-toggle');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const themeKey = 'edu-theme-preference';
  let preference = 'auto';
  try { const saved = localStorage.getItem(themeKey); if (['auto', 'light', 'dark'].includes(saved)) preference = saved; } catch (_) {}
  function applyTheme() {
    const effective = preference === 'auto' ? (systemTheme.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.theme = effective;
    const label = { auto: 'automatico', light: 'chiaro', dark: 'scuro' }[preference];
    theme.textContent = `Tema: ${label}`;
    theme.setAttribute('aria-label', `Tema ${label}. Premi per cambiare modalità.`);
    document.querySelector('meta[name="theme-color"]').content = effective === 'dark' ? '#151d1b' : '#f4f4f1';
  }
  applyTheme();
  theme.addEventListener('click', () => {
    preference = { auto: 'light', light: 'dark', dark: 'auto' }[preference];
    try { localStorage.setItem(themeKey, preference); } catch (_) {}
    applyTheme();
  });
  systemTheme.addEventListener('change', () => { if (preference === 'auto') applyTheme(); });

  $('ieee-example').addEventListener('click', () => { $('ieee-decimal').value = '-13.25'; $('ieee-encode').click(); });

  $('classes-export').addEventListener('click', () => {
    const data = JSON.stringify(loadClasses(), null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'classi.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $('classes-import').addEventListener('change', async (event) => {
    const file = event.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || Array.isArray(data) || typeof data !== 'object' || !Object.entries(data).every(([name, list]) => name.trim() && Array.isArray(list) && list.every((item) => typeof item === 'string'))) throw new Error('Formato non valido.');
      const current = loadClasses();
      const conflicts = Object.keys(data).filter((name) => Object.hasOwn(current, name));
      if (conflicts.length && !confirm(`Sovrascrivere le classi con lo stesso nome? ${conflicts.join(', ')}`)) return;
      saveClasses({ ...current, ...data });
      location.reload();
    } catch (error) { $('manager-status').textContent = `Importazione non riuscita: ${error.message}`; }
    finally { event.target.value = ''; }
  });

  function logic() {
    const op = $('logic-op').value;
    const count = op === 'NOT' ? 1 : Number($('logic-inputs').value);
    const rows = Array.from({length: 2 ** count}, (_, i) => Array.from({length: count}, (_, j) => (i >> (count-j-1)) & 1));
    const calc = bits => { const and = bits.every(Boolean) ? 1 : 0, or = bits.some(Boolean) ? 1 : 0; return ({AND:and, OR:or, NOT:1-bits[0], XOR:bits.reduce((a,b)=>a^b,0), NAND:1-and, NOR:1-or})[op]; };
    $('logic-output').innerHTML = `<table><thead><tr>${['A','B','C'].slice(0,count).map(x=>`<th>${x}</th>`).join('')}<th>${op}</th></tr></thead><tbody>${rows.map(bits => `<tr>${bits.map(x=>`<td>${x}</td>`).join('')}<td>${calc(bits)}</td></tr>`).join('')}</tbody></table>`;
  }
  $('logic-op').addEventListener('change', logic); $('logic-inputs').addEventListener('change', logic); logic();

  function unicode() {
    const box = $('unicode-output'); box.replaceChildren();
    for (const char of $('unicode-input').value) {
      const line = document.createElement('div');
      const bytes = [...new TextEncoder().encode(char)].map(b => b.toString(16).padStart(2,'0').toUpperCase()).join(' ');
      line.textContent = `${char === ' ' ? '(spazio)' : char} — U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')} — UTF-8: ${bytes}`;
      box.append(line);
    }
  }
  $('unicode-input').addEventListener('input', unicode); unicode();

  function subnet() {
    const ip = $('subnet-ip').value.trim(), prefix = Number($('subnet-prefix').value);
    const parts = ip.split('.');
    if (parts.length !== 4 || parts.some(p => !/^\d{1,3}$/.test(p) || Number(p) > 255) || $('subnet-prefix').value === '' || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) { $('subnet-output').textContent = 'Inserisci un indirizzo IPv4 e un prefisso intero da 0 a 32.'; return; }
    const num = parts.reduce((v,p) => ((v << 8) | Number(p)) >>> 0, 0);
    const mask = prefix === 0 ? 0 : (0xffffffff << (32-prefix)) >>> 0;
    const network = (num & mask) >>> 0, broadcast = (network | (~mask)) >>> 0;
    const fmt = n => [24,16,8,0].map(shift => (n >>> shift) & 255).join('.');
    const bin = n => [24,16,8,0].map(shift => ((n >>> shift) & 255).toString(2).padStart(8,'0')).join('.');
    const range = prefix <= 30 ? `${fmt(network+1)} – ${fmt(broadcast-1)}` : prefix === 31 ? `${fmt(network)} – ${fmt(broadcast)} (collegamento punto-punto)` : `${fmt(network)} (singolo indirizzo)`;
    $('subnet-output').textContent = `Maschera: ${fmt(mask)}\nRete: ${fmt(network)}\nBroadcast: ${fmt(broadcast)}\nHost: ${range}\n\nIP:       ${bin(num)}\nMaschera: ${bin(mask)}\nRete:     ${bin(network)}`;
  }
  $('subnet-ip').addEventListener('input', subnet); $('subnet-prefix').addEventListener('input', subnet); subnet();

  let solution = '', explanation = '', clue = '';
  function newExercise() {
    const topic = $('practice-topic').value;
    if (topic === 'base') {
      const n = Math.floor(Math.random()*60)+4; solution = n.toString(2);
      let q = n; const steps = [];
      while (q) { const next = Math.floor(q / 2); steps.push(`${q} ÷ 2 = ${next}, resto ${q % 2}`); q = next; }
      clue = 'Dividi ripetutamente per 2 e leggi i resti dal basso verso l’alto.';
      explanation = `${steps.join('\n')}\nLetti dal basso: ${solution}.`;
      $('practice-question').textContent = `Converti ${n} dalla base 10 alla base 2.`;
    } else if (topic === 'comp') {
      const n = -(Math.floor(Math.random()*50)+1); solution = toComplement2(BigInt(n),8); const positive = (-n).toString(2).padStart(8,'0'); const inverted = positive.replace(/[01]/g, bit => bit === '0' ? '1' : '0');
      clue = 'Scrivi il valore assoluto su 8 bit, inverti ogni bit e aggiungi 1.';
      explanation = `Valore assoluto: ${positive}\nBit invertiti: ${inverted}\nAggiungi 1: ${solution}.`;
      $('practice-question').textContent = `Rappresenta ${n} in complemento a 2 su 8 bit.`;
    } else {
      const n = [0.5, 1, -2.5, 6.5, -13.25][Math.floor(Math.random()*5)]; solution = floatToHex32(n);
      const bits = hexToBin(solution), exponent = parseInt(bits.slice(1,9),2), fraction = parseInt(bits.slice(9),2);
      clue = 'Determina segno, esponente con bias 127 e frazione; poi raggruppa i 32 bit in quartetti.';
      explanation = `Segno: ${bits[0]}\nEsponente: ${bits.slice(1,9)} = ${exponent}, quindi ${exponent} − 127 = ${exponent-127}\nFrazione: ${bits.slice(9)} = ${fraction}/2²³\nValore: (−1)^${bits[0]} × (1 + ${fraction}/2²³) × 2^${exponent-127}\nBit: ${bits}\nHEX: 0x${solution}.`;
      $('practice-question').textContent = `Rappresenta ${n} in IEEE 754 a 32 bit: scrivi 8 cifre esadecimali.`;
    }
    $('practice-answer').value = ''; $('practice-result').textContent = 'Inserisci la tua risposta.';
  }
  $('practice-new').addEventListener('click', newExercise); $('practice-topic').addEventListener('change', newExercise);
  $('practice-check').addEventListener('click', () => { const answer = $('practice-answer').value.trim().replace(/\s/g,'').replace(/^0x/i,'').toLowerCase(); $('practice-result').textContent = answer === solution ? 'Corretto.' : 'Non è corretto. Controlla la rappresentazione e riprova.'; });
  $('practice-clue').addEventListener('click', () => { $('practice-result').textContent = clue; });
  $('practice-hint').addEventListener('click', () => { $('practice-result').textContent = explanation; }); newExercise();

  function contrast() {
    const bg = $('contrast-background').value, fg = $('contrast-color').value;
    const luminance = hex => { const c = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4); return .2126*c[0]+.7152*c[1]+.0722*c[2]; };
    const [a,b] = [luminance(bg),luminance(fg)].sort((x,y)=>y-x); const ratio = (a+.05)/(b+.05);
    $('contrast-result').textContent = `Contrasto: ${ratio.toFixed(2)}:1 — testo normale ${ratio >= 4.5 ? 'AA superato' : 'AA non superato'}; testo grande ${ratio >= 3 ? 'AA superato' : 'AA non superato'}.`;
    $('contrast-preview').style.backgroundColor = bg;
    $('contrast-preview').style.color = fg;
    $('contrast-text-value').textContent = fg.toUpperCase();
    $('contrast-background-value').textContent = bg.toUpperCase();
  }
  function updateHsl() {
    const bg = $('color-picker').value;
    const rgb = [1,3,5].map(i => parseInt(bg.slice(i,i+2),16)/255), max=Math.max(...rgb), min=Math.min(...rgb), d=max-min, l=(max+min)/2;
    let h=0; if (d) { if(max===rgb[0]) h=((rgb[1]-rgb[2])/d)%6; else if(max===rgb[1]) h=(rgb[2]-rgb[0])/d+2; else h=(rgb[0]-rgb[1])/d+4; h=(h*60+360)%360; }
    const sat=d ? d/(1-Math.abs(2*l-1)) : 0;
    $('color-hsl').textContent = `hsl(${Math.round(h)}, ${Math.round(sat*100)}%, ${Math.round(l*100)}%)`;
  }
  for (const [button, source] of [['color-copy-rgb', 'color-rgb'], ['color-copy-hsl', 'color-hsl']]) {
    $(button).addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($(source).textContent); $('color-copy-status').textContent = 'Valore copiato.'; }
      catch (_) { $('color-copy-status').textContent = 'Copia automatica non disponibile: seleziona il valore.'; }
    });
  }
  $('color-picker').addEventListener('input', updateHsl); $('color-hex').addEventListener('input', () => setTimeout(updateHsl, 0)); $('color-grid').addEventListener('click', updateHsl); updateHsl();
  $('contrast-color').addEventListener('input', contrast); $('contrast-background').addEventListener('input', contrast); contrast();
});
