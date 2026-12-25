(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const night = $('night');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let toastTimer;
  function tell(words) {
    clearTimeout(toastTimer);
    $('notice').textContent = words;
    $('notice').classList.add('show');
    toastTimer = setTimeout(() => $('notice').classList.remove('show'), 3500);
  }
  function toggle(button, active, next) {
    $(button).setAttribute('aria-pressed', String(active));
    $(button).setAttribute('aria-label', next);
    $(button).title = next;
  }

  // The music is local and starts only in response to the listener.
  const tune = $('tune');
  tune.volume = .68;
  tune.addEventListener('playing', () => toggle('music', true, '暂停音乐'));
  tune.addEventListener('pause', () => toggle('music', false, '播放音乐'));
  $('music').addEventListener('click', async () => {
    if (!tune.paused) return tune.pause();
    try { await tune.play() }
    catch (error) {
      if (error.name !== 'AbortError') tell('暂时无法播放音乐，请再试一次。');
    }
  });

  // All coordinates refer to the actual lamps in the two illustrations.
  const lamps = {
    wide: [[1200,190],[1152,239],[1128,278],[1271,270],[1233,318],[1193,363],[1139,385],[1064,400],[1189,422],[1265,402],[1101,468],[1313,490],[1216,502],[1070,500],[1043,510],[1305,541],[1266,575],[1369,568],[1001,587],[1075,590],[1012,627],[1159,617],[1118,637],[1186,673],[1213,692],[1261,673],[1314,689],[1385,695],[1405,684],[1276,723],[1033,745],[985,756],[1387,754]],
    tall: [[528,1090],[502,1130],[481,1160],[550,1189],[523,1220],[489,1236],[437,1246],[574,1246],[522,1262],[461,1295],[616,1313],[541,1318],[438,1317],[610,1343],[574,1368],[648,1363],[388,1385],[439,1381],[395,1408],[503,1401],[474,1413],[523,1436],[540,1450],[575,1437],[609,1448],[660,1453],[671,1448],[556,1463],[415,1491],[375,1500],[652,1491]]
  };
  let dots = [], width, height, screenStar, scale, snowing = !reduced.matches;
  const flakes = $('flakes').getContext('2d'), magic = $('magic').getContext('2d');
  const range = (a, b) => a + Math.random() * (b - a);
  const soft = document.createElement('canvas');
  soft.width = soft.height = 64;
  const brush = soft.getContext('2d');
  const mist = brush.createRadialGradient(32,32,0,32,32,32);
  mist.addColorStop(0,'#fff'); mist.addColorStop(.24,'#ebfaffae'); mist.addColorStop(1,'#cfeaff00');
  brush.fillStyle = mist; brush.fillRect(0,0,64,64);

  function resetFlake(first) {
    const z = Math.random() ** 2;
    return { x: range(-15,width+15), y: first ? range(0,height) : -10,
      r: (.65 + z*1.7) * scale, speed: (12 + z*36)*scale,
      wind: range(-6, 8), phase: range(0,6.28), opacity: range(.37,.97),
      diffuse: z > .84 || Math.random() < .12 };
  }
  function measure() {
    width = night.clientWidth; height = night.clientHeight;
    scale = Math.max(.76,Math.min(1.4,width/1400));
    const density = Math.min(2, devicePixelRatio || 1);
    for (const ctx of [flakes,magic]) {
      ctx.canvas.width = Math.round(width*density);
      ctx.canvas.height = Math.round(height*density);
      ctx.setTransform(density,0,0,density,0,0);
    }
    const tall = portrait.matches;
    const w = tall ? 863 : 1672, h = tall ? 1823 : 941;
    const rect = $('scene').getBoundingClientRect(), box = night.getBoundingClientRect();
    const at = ([x,y]) => ({x:rect.left-box.left+x*rect.width/w, y:rect.top-box.top+y*rect.height/h});
    screenStar = at(tall ? [510,1037] : [1175,116]);
    const coords = tall ? lamps.tall : lamps.wide;
    dots = coords.map(at);
    $('bulbs').replaceChildren(...coords.map(([x,y],i) => {
      const light = document.createElement('i');
      light.style.cssText = 'left:'+x*100/w+'%;top:'+y*100/h+'%;--cycle:'+(2+i%5*.55)+'s;--delay:-'+(i%7)*.49+'s';
      if (tall) light.style.width = '4%';
      return light;
    }));
    particles = Array.from({length:Math.min(460,Math.max(78,Math.round(width*height/5100)))}, () => resetFlake(true));
  }
  let particles = [], lastTick = 0, snowRequest = null;
  function snowfall(now) {
    snowRequest = null;
    if (!snowing || document.hidden) return;
    const dt = Math.min(.055,(now-lastTick)/1000);
    lastTick = now;
    flakes.clearRect(0,0,width,height);
    flakes.fillStyle = '#f3fcff';
    for (const p of particles) {
      p.y += p.speed*dt;
      p.x += (p.wind + Math.sin(now*.00083+p.phase)*10 + Math.sin(now*.0002)*5)*dt;
      if (p.y > height+8) Object.assign(p,resetFlake(false));
      if (p.x < -20) p.x = width+12;
      if (p.x > width+20) p.x = -12;
      flakes.globalAlpha = p.opacity*(.89+.11*Math.sin(now*.0018+p.phase));
      if (p.diffuse) {
        const size = p.r*5.2;
        flakes.drawImage(soft, p.x-size/2, p.y-size/2, size, size);
      } else {
        flakes.beginPath(); flakes.arc(p.x,p.y,p.r,0,Math.PI*2); flakes.fill();
      }
    }
    snowRequest = requestAnimationFrame(snowfall);
  }
  function setSnow(on) {
    snowing = on;
    toggle('snow',on,on ? '暂停飘雪' : '开始飘雪');
    if (snowRequest !== null) cancelAnimationFrame(snowRequest);
    snowRequest = null;
    if (on && !document.hidden) snowRequest = requestAnimationFrame(snowfall);
    else flakes.clearRect(0,0,width,height);
  }
  $('snow').addEventListener('click', () => setSnow(!snowing));
  document.addEventListener('visibilitychange', () => setSnow(snowing));
  reduced.addEventListener('change', () => setSnow(!reduced.matches));
  measure(); setSnow(snowing);
  new ResizeObserver(measure).observe(night);
  portrait.addEventListener('change', measure);

  function glint(ctx,x,y,r) {
    ctx.beginPath();
    ctx.moveTo(x,y-r*1.4);
    ctx.quadraticCurveTo(x+r*.12,y-r*.11,x+r,y);
    ctx.quadraticCurveTo(x+r*.12,y+r*.11,x,y+r*1.4);
    ctx.quadraticCurveTo(x-r*.12,y+r*.11,x-r,y);
    ctx.quadraticCurveTo(x-r*.12,y-r*.11,x,y-r*1.4);
    ctx.fill();
  }
  let sparkRequest;
  function lightTree() {
    tell('星星亮了，闭上眼睛许个愿吧。');
    cancelAnimationFrame(sparkRequest);
    const start = performance.now();
    const last = Math.max(...dots.map(p=>p.y));
    const stars = dots.map(p=>({...p, delay:(last-p.y)/(last-screenStar.y)*1000}));
    const rays = Array.from({length:88}, () => ({
      angle:range(0,Math.PI*2), speed:range(.12,1)*Math.min(width*.3,height*.25),
      size:range(1.6,6)*scale, delay:range(820,1370)
    }));
    const flash = (p, r, opacity, core = true) => {
      magic.globalAlpha = Math.max(0,Math.min(1,opacity));
      magic.shadowColor='#ffb617'; magic.shadowBlur=r*2;
      magic.fillStyle='#ffdc74'; glint(magic,p.x,p.y,r);
      if (core) { magic.fillStyle='#fffbe0'; glint(magic,p.x,p.y,r*.64) }
    };
    const animate = now => {
      const clock = now-start;
      magic.clearRect(0,0,width,height);
      magic.globalCompositeOperation = 'lighter';
      if (reduced.matches) {
        flash(screenStar,21*scale,.85);
        setTimeout(()=>magic.clearRect(0,0,width,height),1350);
        return;
      }
      for (const p of stars) {
        const t = (clock-p.delay)/1150;
        if (t>=0 && t<1) {
          const s = Math.sin(t*Math.PI);
          flash(p,(3+9*s)*scale,s);
        }
      }
      if (clock>800 && clock<3050) {
        const b = Math.sin(Math.PI*(clock-800)/2250);
        flash(screenStar,Math.min(width*.057,height*.045,39)*b,b*.67);
      }
      for (const ray of rays) {
        const t = (clock-ray.delay)/1930;
        if (t<0 || t>=1) continue;
        const d = ray.speed*(1-Math.pow(1-t,2.2)), radius = ray.size*Math.sin(Math.PI*t);
        flash({x:screenStar.x+Math.cos(ray.angle)*d,y:screenStar.y+Math.sin(ray.angle)*d+t*t*60*scale}, radius, 1-t*t, false);
      }
      if (clock<3380) sparkRequest=requestAnimationFrame(animate);
    };
    sparkRequest = requestAnimationFrame(animate);
  }
  $('tree').addEventListener('click', lightTree);
  const foxWords = ['小狐狸说，树顶的星星在等你许愿。','小狐狸说，我在红邮筒里留了一封信。','小狐狸说，围巾系好，别让风钻进来。'];
  let line = 0;
  $('fox').addEventListener('click', () => tell(foxWords[line++ % foxWords.length]));

  // The letter, editor and image preview share one accessible dialog.
  const dialog = $('post');
  const text = $('greet');
  const messages = [text.value, '愿你回家的路上有月光，推开门有饭香，喜欢的人就坐在你身旁。', '今年最开心的事之一，\n是和你一起度过了许多普通的日子。\n圣诞快乐，明年也要常见面。', '把初雪分你一半，另一半留到我们见面。圣诞快乐！', '愿日子像刚烤好的面包，暖烘烘，香喷喷。愿你每天都能睡一个好觉。'];
  const modes = {message:'一封雪夜来信',compose:'写张圣诞贺卡',ready:'你的圣诞贺卡'};
  let generation = 0, current = 0;
  function open(mode) {
    for (const key of Object.keys(modes)) $(key).hidden = key !== mode;
    dialog.dataset.mode = mode;
    $('paper-title').textContent = modes[mode];
    $('problem').hidden = true;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $('close').focus({preventScroll:true});
  }
  $('read').onclick = $('mailbox').onclick = () => open('message');
  $('write').onclick = $('make').onclick = $('edit').onclick = () => open('compose');
  $('close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() });
  dialog.addEventListener('close', () => { generation++; $('preview').disabled = false });
  function count() {
    $('length').value = text.value.length;
    text.setCustomValidity(text.value.trim() ? '' : '请写下一句祝福。');
  }
  text.addEventListener('input', count); count();
  $('another').onclick = () => {
    current = (current+1)%messages.length;
    text.value = messages[current]; count();
  };
  $('save').onclick = () => { $('save-hint').textContent = '若没有开始下载，可长按或右键图片保存。' };

  // Portrait postcard. Text never travels to a server, even when the site is online.
  function linesFor(ctx,value,maxWidth) {
    const rows = [];
    for (const para of value.trim().split(/\n+/)) {
      let row = '';
      const parts = typeof Intl.Segmenter === 'function'
        ? Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(para),item=>item.segment)
        : Array.from(para);
      for (const c of parts) {
        if (row && ctx.measureText(row+c).width>maxWidth && !/^[，。、？！；：”’」）,.!?]$/.test(c)) {
          rows.push(row.trim()); row = '';
        }
        row += c;
      }
      if (row.trim()) rows.push(row.trim());
    }
    return rows;
  }
  let art;
  function getArt() {
    if (!art) {
      art = new Image();
      art.src = 'assets/portrait.webp';
    }
    return art.decode().then(()=>art);
  }
  async function drawCard(recipient,words,sender) {
    const [background] = await Promise.all([getArt(), document.fonts.load('160px SnowScript','Merry Christmas'), document.fonts.ready]);
    const c = document.createElement('canvas');
    c.width=1080; c.height=1920;
    const ctx = c.getContext('2d');
    ctx.drawImage(background,0,-175,1080,background.height*1080/background.width);
    ctx.textAlign = 'center';
    const type = (size) => '500 '+size+'px "Songti SC", "Noto Serif CJK SC", "STZhongsong", "SimSun", "PingFang SC", sans-serif';
    const gold = '#f3d597', cream = '#fff4d4';
    ctx.fillStyle=gold;
    ctx.font='32px Georgia, serif';
    ctx.fillText('D E C E M B E R   2 5',540,126);
    for (const x of [326,754]) {
      glint(ctx,x,114,10); ctx.fillRect(x+(x===326?-125:20),113,105,2);
    }
    ctx.fillStyle=cream; ctx.shadowColor='#d28a4766'; ctx.shadowBlur=18;
    ctx.font='162px SnowScript, cursive';
    ctx.fillText('Merry Christmas',527,333,920);
    ctx.shadowBlur=0;
    ctx.fillStyle=gold;
    glint(ctx,540,410,14); glint(ctx,493,410,5); glint(ctx,587,410,5);
    let size=46, rows, leading;
    const value = words.trim().split(/\n+/).filter(x=>x.trim());
    const clean = value.join(value.length>6?' ':'\n');
    do {
      ctx.font=type(size); rows=linesFor(ctx,clean,795);
      leading=Math.round(size*1.7);
      if (leading*rows.length<=406) break;
      size -= 2;
    } while(size>=24);
    let y=739-(rows.length-1)*leading/2;
    if (recipient) {
      ctx.font=type(42); ctx.fillStyle=gold;
      ctx.fillText('致 '+recipient,540,y-102,870);
    }
    ctx.fillStyle=cream; ctx.font=type(size);
    for (const row of rows) { ctx.fillText(row,540,y,900); y+=leading }
    if (sender) {
      ctx.fillStyle=gold; ctx.font=type(40);
      ctx.fillText('—  '+sender,540,y-leading+96,860);
    }
    return c.toDataURL('image/png');
  }
  $('compose').addEventListener('submit',async event => {
    event.preventDefault();
    const id = ++generation;
    $('preview').disabled = true;
    $('problem').hidden = true;
    try {
      const who = $('to').value.trim(), words = text.value.trim(), name = $('from').value.trim();
      const url = await drawCard(who,words,name);
      if (generation !== id || !dialog.open) return;
      $('card').src = $('save').href = url;
      $('card').alt = [who,words,name].filter(Boolean).join('，');
      $('save-hint').textContent = '手机上也可以长按贺卡保存。';
      open('ready');
    } catch {
      if (generation !== id) return;
      $('problem').textContent = '贺卡还没画好，请稍后再试。';
      $('problem').hidden = false;
    } finally {
      if (generation === id) $('preview').disabled = false;
    }
  });
})();
