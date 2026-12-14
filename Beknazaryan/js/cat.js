(() => {
    const layer = document.getElementById('studio-cat');
    const button = layer.querySelector('button');
    const canvas = button.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const toggle = document.getElementById('cat-toggle');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const hover = matchMedia('(hover: hover)');
    const modal = document.getElementById('service-modal');
    const viewer = document.getElementById('viewer');
    let enabled = true;
    try { enabled = localStorage.getItem('studio-cat') !== 'off'; } catch {}
    let x = window.innerWidth * .19;
    let direction = 1;
    let distance = 0;
    let y = innerHeight - 8; // Viewport coordinates at the centre of the paws.
    let mode = 'walk';
    let remaining = 1.6;
    let outings = [];
    let lastOuting = '';
    let lastLine = null;
    const recentLetters = [];
    const idlePoses = ['sit','think','loaf','meow','tall','peek'];
    let idleBag = [];
    let idlePose = 'sit';
    let idleDuration = 1.8;
    let restUntil = performance.now() + idleDuration * 1000;
    let landedAt = -Infinity;
    let stretchUntil = 0;
    let glanceAgain = 0;
    const random = (lo, hi) => lo + Math.random() * (hi-lo);
    function drawFrom(bag) { return bag.splice(Math.floor(Math.random()*bag.length),1)[0]; }
    let support = null;
    let jump = null;
    let departed = null;
    let velocity = 0;
    let wallTop = 90;
    let tilt = 0;
    let pull = 0;
    let nextMark = 14;
    let stride = 0;
    let drag = null;
    let suppressClick = false;
    let stolen = null;
    let sparkleUntil = 0;
    let scrollSample = scrollY;
    let scrollTime = performance.now();
    let platforms = [];
    let scanAt = 0;
    let happyUntil = 0;
    let last = 0;
    let request = 0;
    // All poses share the same face and palette. Coordinates are in a 72 × 56 sprite.
    canvas.width = 144;
    canvas.height = 112;
    const ink = '#181419';
    const cream = '#fff4da';
    const pointer = {x: 0, y: 0, time: -Infinity};
    let frameKey = '';
    function shape(path) { ctx.fill(new Path2D(path)); }
    function stroke(path, width, colour = ink) {
        ctx.strokeStyle = colour; ctx.lineWidth = width;
        ctx.stroke(new Path2D(path));
    }
    function oval(cx, cy, rx, ry) {
        ctx.beginPath(); ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2); ctx.fill();
    }
    function face(cx, cy, angle, closed, now) {
        ctx.save(); ctx.translate(cx,cy); ctx.rotate(angle);
        shape('M-14 3 Q-15 -4 -13 -14 Q-12 -17 -10 -15 L-5 -9 Q0 -11 5 -9 L11 -15 Q13 -17 13 -13 L15 1 Q16 11 1 11 Q-13 12 -14 3Z');
        const gaze = now-pointer.time < 1800 ? clamp((pointer.x-x)*direction/80,-1,1) : .15;
        for (const eye of [-6,6]) {
            if (closed) stroke('M'+(eye-3)+' 2 q3 -4 6 0',1.5,cream);
            else {
                ctx.fillStyle = cream; oval(eye,0,4.2,4.7);
                ctx.fillStyle = ink; oval(eye+gaze*.6,.1,2.7,3.2);
            }
        }
        stroke('M-12 5 l-4 1 M-12 7 l-3 2 M12 4 l4 -1 M12 7 l3 1',.9,cream);
        ctx.restore();
    }
    function draw(pose, now) {
        const frame = reduced.matches ? 0 : Math.floor(now/70);
        const key = [pose,frame,direction].join('/');
        if (key === frameKey) return;
        frameKey = key;
        ctx.setTransform(2,0,0,2,0,0); ctx.clearRect(0,0,72,56); ctx.save();
        if (direction < 0) { ctx.translate(72,0); ctx.scale(-1,1); }
        ctx.fillStyle = ink; ctx.lineCap = ctx.lineJoin = 'round';
        const wave = Math.sin(frame*.48), step = Math.sin(distance*.17);
        const blink = frame%71===33;
        if (['climb','slide','held','tall'].includes(pose)) {
            const hang = pose==='climb' || pose==='slide';
            const reach = pose==='climb' ? wave*3 : 0;
            stroke('M32 40 Q10 55 '+(12+wave*3)+' 33',4);
            shape('M29 22 Q30 16 42 17 Q48 22 47 39 Q46 47 33 46 Q23 45 29 22Z');
            stroke('M32 39 q-3 5 -2 12 M42 39 q0 6 4 11',4.5);
            if (hang) {
                stroke('M31 27 Q26 16 27 '+(6+reach)+' M43 27 Q47 17 47 '+(6-reach),4.4);
                for (const [px,py] of [[27,6+reach],[47,6-reach]]) {
                    oval(px,py,3.4,2.8);
                    for (let k=-1;k<=1;k++) stroke('M'+(px+k*2)+' '+py+' l0 -3',.9);
                }
            } else stroke('M30 25 l-5 9 M43 25 l6 7',4.4);
            ctx.save();
            if (pose==='tall') {ctx.translate(0,-5);ctx.scale(1,1.08);}
            ctx.translate(37,hang?23:15); ctx.scale(.77,.77);
            face(0,0,hang?-.14:.08,blink,now); ctx.restore();
        } else if (['sit','think','meow','peek','pet'].includes(pose)) {
            stroke('M35 46 Q17 51 '+(7+wave*1.5)+' 45',5);
            shape('M26 27 Q25 16 40 17 Q50 18 53 33 Q60 51 44 51 L29 51 Q18 49 26 27Z');
            face(38,25,pose==='think'?-.18:wave*.035,pose==='pet'||blink,now);
            if (pose==='meow') stroke('M36 31 q2 3 4 0',1.2,cream);
            if (pose==='think') {
                for (let i=0;i<8;i++) {
                    const a=i*Math.PI/4;
                    ctx.fillStyle='rgba(255,244,218,'+(.2+.8*((i+frame)%8)/7)+')';
                    oval(38+Math.cos(a)*3.3,18+Math.sin(a)*3.3,.85,.85);
                }
            }
        } else if (['loaf','stretch','land'].includes(pose)) {
            const stretch=pose==='stretch';
            stroke('M18 40 Q9 34 15 24 Q22 17 '+(19+wave*3)+' 12',4.5);
            shape('M9 42 Q9 27 24 28 Q37 28 45 36 Q53 46 63 47 Q56 52 24 51 Q8 51 9 42Z');
            if (stretch) stroke('M40 43 Q53 51 66 49',4);
            ctx.save();ctx.translate(stretch?50:46,43);ctx.scale(1,stretch?.68:.72);
            face(0,0,-.08,blink,now);ctx.restore();
        } else {
            const air=pose==='jump'||pose==='fall';
            const gait=air?1:step;
            ctx.translate(0,air?-2:-Math.abs(step)*1.3);
            stroke('M18 33 Q8 33 9 19 Q9 8 '+(6+wave*3)+' 6',4.5);
            for (const [px,sign] of [[17,1],[22,-1],[41,-1],[46,1]]) {
                const end=air?(px<30?-6:6):gait*sign*4.8;
                stroke('M'+px+' 32 q'+(-sign*1.5)+' 7 '+end+' '+(air?12:16-Math.max(0,step*sign)*3),4.5);
            }
            shape('M13 35 C10 23 20 15 30 16 Q42 16 49 30 L48 39 Q37 29 31 30 Q23 30 19 39 Q15 42 13 35Z');
            face(51,30,air?-.1:.06,blink,now);
        }
        ctx.restore();
    }

    const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
    const mouth = document.createElement('span');
    mouth.className = 'cat-letter';
    mouth.setAttribute('aria-hidden', 'true');
    button.append(mouth);

    // A range yields one ink line per wrapped fragment, even in a multiline heading.
    function scan() {
        const lines = [];
        const headerEnd = document.querySelector('header').getBoundingClientRect().bottom;
        for (const heading of document.querySelectorAll('main h1, main h2, main h3, main h4, .intro p')) {
            const box = heading.getBoundingClientRect();
            if (!box.width || box.bottom < headerEnd || box.top > innerHeight) continue;
            const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                const node = walker.currentNode;
                if (!/\p{L}/u.test(node.data)) continue;
                const range = document.createRange();
                range.selectNodeContents(node);
                for (const rect of range.getClientRects()) {
                    const top = rect.top + rect.height * .18;
                    if (rect.width < 18 || top < headerEnd + button.offsetHeight || top > layer.clientHeight - 12) continue;
                    lines.push({node, left: rect.left, right: rect.right, y: top});
                }
            }
        }
        platforms = lines;
    }

    function returnLetter(animate) {
        if (!stolen) return;
        const {range, cover, timer} = stolen;
        stolen = null;
        clearTimeout(timer);
        const home = range.getBoundingClientRect();
        const from = mouth.getBoundingClientRect();
        const copy = mouth.cloneNode(true);
        mouth.textContent = '';
        function restore() {
            if (cover) cover.replaceWith(...cover.childNodes);
            else window.CSS.highlights.delete('cat-borrowed');
            copy.remove();
        }
        if (!animate || reduced.matches || !home.width || home.bottom < 0 || home.top > innerHeight) {
            restore();
            return;
        }
        copy.className = 'cat-return';
        layer.append(copy);
        copy.style.left = from.left + 'px';
        copy.style.top = from.top + 'px';
        const bend = (home.top-from.top)/2 - 20;
        const flight = copy.animate([{transform:'translate(0,0)'}, {
            transform:'translate('+((home.left-from.left)/2)+'px,'+bend+'px) rotate(-18deg)'
        }, {
            transform:'translate(' + (home.left-from.left) + 'px,' + (home.top-from.top) + 'px)'
        }], {duration:420, easing:'ease-out'});
        flight.onfinish = flight.oncancel = restore;
    }

    function takeLetter(line) {
        if (stolen || !line.node.isConnected) return;
        let best = null;
        let nearest = Infinity;
        const text = line.node.data;
        for (const match of text.matchAll(/\p{L}/gu)) {
            const range = document.createRange();
            range.setStart(line.node, match.index);
            range.setEnd(line.node, match.index + match[0].length);
            const rect = range.getBoundingClientRect();
            const gap = Math.abs(rect.left - (x + direction * 14));
            if (Math.abs(rect.top + rect.height * .18 - line.y) < 3 && gap < nearest) {
                best = range;
                nearest = gap;
            }
        }
        if (!best || nearest > 32) return;
        mouth.textContent = best.toString();
        recentLetters.unshift(best.toString().toLocaleLowerCase('ru'));
        recentLetters.length = Math.min(4,recentLetters.length);
        let cover;
        if (window.CSS?.highlights && window.Highlight) {
            CSS.highlights.set('cat-borrowed', new Highlight(best));
        } else {
            cover = document.createElement('span');
            cover.style.color = 'transparent';
            best.surroundContents(cover);
            best.selectNodeContents(cover);
            scanAt = 0;
        }
        stolen = {range:best, cover, timer:setTimeout(() => returnLetter(true), 3900)};
    }

    function mark(scratch) {
        const el = document.createElement('i');
        const pawX = x + direction * button.offsetWidth * .12;
        el.className = scratch ? 'cat-scratch' : 'cat-print';
        el.setAttribute('aria-hidden','true');
        el.style.left = (scratch ? pawX - 10 : x - direction * 12) + 'px';
        el.style.top = (y - (scratch ? button.offsetHeight*1.35 : 6 + stride++ % 2 * 4)) + 'px';
        el.style.transform = 'rotate(' + direction * (scratch ? 9 : 75) + 'deg)';
        layer.prepend(el);
        el.addEventListener('animationend', () => el.remove(), {once:true});
    }

    function advance(amount, scratch = false) {
        distance += Math.abs(amount);
        if (distance >= nextMark) {
            mark(scratch);
            nextMark = distance + (scratch ? 35 : 21);
        }
    }

    function fall() {
        if (mode !== 'fall') departed = support;
        mode = 'fall';
        support = null;
        velocity = 40;
        tilt = 0;
    }

    function land(line, floor) {
        departed = null;
        support = line;
        y = line ? line.y : floor;
        mode = 'walk';
        tilt = 0;
        landedAt = performance.now();
        remaining = line ? random(2.2,4.2) : random(1.2,2.4);
    }

    function move(dt, now, floor, half, width) {
        const edge = direction > 0 ? width - half : half;
        if (mode === 'approach') {
            const dx = jump.toX-x;
            const walk = Math.sign(dx)*Math.min(Math.abs(dx),112*dt);
            if (Math.abs(dx)>100) { x += walk; advance(walk); }
            else { mode = 'crouch'; jump.ready = now+230; }
        } else if (mode === 'crouch') {
            if (now >= jump.ready) { jump.x=x; jump.y=y; mode='jump'; }
        } else if (mode === 'jump') {
            jump.t = Math.min(1, jump.t + dt / jump.duration);
            const t = jump.t;
            x = jump.x + (jump.toX - jump.x) * t;
            y = jump.y + (jump.line.y - jump.y) * t - 4 * jump.arc * t * (1-t);
            if (t === 1) {
                land(jump.line, floor);
                if (jump.borrow) takeLetter(jump.line);
            }
        } else if (mode === 'fall') {
            velocity += 1150 * dt;
            const below = platforms.filter(p => p.node !== departed?.node && p.y >= y && p.y <= y + velocity * dt && x >= p.left && x <= p.right);
            y += velocity * dt;
            if (below.length) land(below.sort((a,b) => a.y-b.y)[0],floor);
            else if (y >= floor) land(null,floor);
        } else if (mode === 'climb' || mode === 'slide') {
            const sliding = mode === 'slide';
            tilt = direction * (sliding ? 5 : 10);
            y += dt * (sliding ? 135 : -96 * (1 + .42*Math.sin(now/155)));
            if (sliding) advance(180 * dt, true);
            if (!sliding && y <= Math.max(75, wallTop)) mode = 'slide';
            if (y >= floor) { direction *= -1; land(null, floor); }
        } else if (mode === 'to-wall') {
            const dx = edge - x;
            x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 190);
            advance(dt * 190);
            if (Math.abs(dx) < 3) mode = 'climb';
        } else {
            if (!support) y = floor;
            remaining -= dt;
            const lo = support ? Math.max(half, support.left) : half;
            const hi = support ? Math.min(width-half, support.right) : width-half;
            const pace = dt * (49 + 12*Math.sin(now/420));
            x += pace * direction;
            if (x >= hi || x <= lo) { x = clamp(x,lo,hi); direction = x <= lo ? 1 : -1; }
            advance(pace);
            if (remaining > 0) return;
            if (support) {
                // Step clear of the line before gravity takes over.
                x = clamp(x + direction * 12, half, width-half);
                y += 4;
                fall();
                velocity = -95;
                return;
            }
            // Mix activities without sending the cat on the same lap each time.
            if (!outings.length) outings = ['perch','perch','rest','wall','wander'];
            let trip = drawFrom(outings);
            if (trip === lastOuting && outings.some(choice => choice !== trip)) {
                const alternate = outings.findIndex(choice => choice !== trip);
                [trip,outings[alternate]] = [outings[alternate],trip];
            }
            lastOuting = trip;
            if (trip === 'perch' && platforms.length) {
                const candidates = platforms.filter(line => line.node !== lastLine && line.y < floor-20);
                const choices = candidates.length ? candidates : platforms;
                const line = choices[Math.floor(Math.random()*choices.length)];
                lastLine = line.node;
                // Aim at an actual character. Favour letters we have not borrowed recently.
                const spots = [];
                for (const match of line.node.data.matchAll(/\p{L}/gu)) {
                    const r = document.createRange();
                    r.setStart(line.node,match.index); r.setEnd(line.node,match.index+match[0].length);
                    const box = r.getBoundingClientRect();
                    if (Math.abs(box.top+box.height*.18-line.y)<3 && box.left>=half && box.right<=width-half)
                        spots.push({x:box.left, letter:match[0].toLocaleLowerCase('ru')});
                }
                const fresh = spots.filter(spot => !recentLetters.includes(spot.letter));
                const pool = fresh.length ? fresh : spots;
                const spot = pool.length ? pool[Math.floor(Math.random()*pool.length)].x : (line.left+line.right)/2;
                direction = spot >= x ? 1 : -1;
                const toX = clamp(spot-direction*14, Math.max(half,line.left),Math.min(width-half,line.right));
                jump = {x,y,toX,line,t:0,duration:clamp(Math.hypot(toX-x,line.y-y)/690,.48,1.3),
                    arc:Math.min(85,line.y*.22), borrow:!recentLetters.length || Math.random()<.78};
                mode = 'approach';
            } else if (trip === 'wall') {
                direction = Math.random()<.72 ? (x<width/2?-1:1) : (x<width/2?1:-1);
                mode = 'to-wall';
                wallTop = floor*random(.23,.63);
            } else if (trip === 'wander') {
                if (Math.random()<.55) direction *= -1;
                remaining = random(1.7,3.8);
            } else {
                if (!idleBag.length) idleBag = idlePoses.slice();
                idlePose = drawFrom(idleBag);
                idleDuration = random(2.1,3.1);
                restUntil = now+1000*idleDuration;
                remaining = random(.5,1.4);
            }
        }
    }

    function tick(now) {
        const dt = last ? Math.min((now-last)/1000,.06) : 0;
        last = now;
        const floor = layer.clientHeight - 2;
        const width = layer.clientWidth;
        const half = button.offsetWidth/2;
        const happy = now < happyUntil;
        if (now >= scanAt && !reduced.matches) { scan(); scanAt = now+400; }
        if (!drag && !reduced.matches) {
            if (mode === 'walk' && support) {
                const line = platforms.find(p => p.node === support.node && Math.abs(p.y-support.y)<12);
                if (line) { support = line; y = line.y; } else fall();
            }
            const pause = mode === 'walk' && (now < restUntil || now < stretchUntil || happy || button.matches(':focus-visible') || (hover.matches && button.matches(':hover')));
            if (!pause) move(dt,now,floor,half,width);
        }
        x = clamp(x,half,width-half);
        y = clamp(y,button.offsetHeight,floor);
        const resting = now < restUntil && mode === 'walk';
        let pose = mode === 'crouch' ? 'loaf' : mode;
        if (mode === 'walk') {
            if (happy) pose = 'pet';
            else if (now < stretchUntil) pose = 'stretch';
            else if (!reduced.matches && now-landedAt < 230) pose = 'land';
            else if (resting) pose = idlePose;
        }
        let peek = 0;
        if (pose === 'peek') {
            const progress = (now-restUntil)/(idleDuration*1000)+1;
            peek = Math.min(1,progress*5,(1-progress)*5)*button.offsetHeight*.57;
        }
        pull *= Math.exp(-dt*5);
        if (pose === 'held') tilt *= Math.exp(-dt*3);
        const elastic = pose === 'held' && !reduced.matches ? pull : 0;
        const reach = pose === 'stretch' ? Math.min(1,Math.abs(pointer.x-x)/85) : 0;
        canvas.style.transformOrigin = direction>0 ? '25% 90%' : '75% 90%';
        canvas.style.transform = 'scale('+(1+.30*reach-.10*elastic)+','+(1-.12*reach+.28*elastic)+')';
        button.classList.toggle('is-dizzy', now<sparkleUntil && !reduced.matches);
        button.dataset.pose = pose;
        button.style.transform = 'translate(' + Math.round(x-half) + 'px,' +
            Math.round(y+peek-button.offsetHeight*.91) + 'px) rotate(' + tilt + 'deg)';
        mouth.style.right = direction > 0 ? '3%' : 'auto';
        mouth.style.left = direction < 0 ? '3%' : 'auto';
        button.dataset.motion = mode;
        button.classList.toggle('is-happy',happy);
        draw(pose,now);
        request = requestAnimationFrame(tick);
    }

    function sync() {
        cancelAnimationFrame(request);
        last = 0;
        returnLetter(false);
        if (drag && button.hasPointerCapture(drag.id)) button.releasePointerCapture(drag.id);
        drag = null;
        mode = 'walk'; tilt = 0; support = null; scanAt = 0;
        layer.hidden = !enabled || document.hidden || modal.classList.contains('open') || viewer.open;
        toggle.setAttribute('aria-pressed',String(enabled));
        toggle.textContent = enabled ? 'Спрятать котика' : 'Показать котика';
        layer.querySelectorAll('i').forEach(el => el.remove());
        y = layer.clientHeight-2;
        if (!layer.hidden) request = requestAnimationFrame(tick);
    }

    window.addEventListener('scroll', () => {
        const now = performance.now();
        const delta = scrollY-scrollSample;
        const fast = delta > 75 || (delta > 10 && delta / Math.max(8,now-scrollTime) > .85);
        scrollSample = scrollY; scrollTime = now; scanAt = 0;
        if (layer.hidden || drag || reduced.matches) return;
        if (fast) {
            restUntil = stretchUntil = 0;
            if (mode !== 'fall') y = Math.max(button.offsetHeight+12, y - Math.min(165, Math.max(55,delta)));
            fall();
        } else if (support) {
            y -= delta;
            support.y -= delta;
        } else if (['approach','jump','crouch'].includes(mode)) fall();
        layer.querySelectorAll('i').forEach(el => el.remove());
    }, {passive:true});

    window.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || drag || layer.hidden) return;
        const now = performance.now();
        pointer.x = e.clientX; pointer.y = e.clientY; pointer.time = now;
        const gap = Math.hypot(pointer.x-x,pointer.y-(y-button.offsetHeight*.45));
        if (mode==='walk' && !reduced.matches && gap<135 && gap>12 && now>glanceAgain) {
            direction = pointer.x>=x ? 1 : -1;
            stretchUntil = now+1450; glanceAgain = now+3400;
        }
    }, {passive:true});
    button.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        suppressClick = false;
        drag = {id:e.pointerId, startX:e.clientX, startY:e.clientY, dx:x-e.clientX, dy:y-e.clientY, moved:false, swings:0, sign:0};
        button.setPointerCapture(e.pointerId);
    });
    button.addEventListener('pointermove', e => {
        if (!drag || drag.id !== e.pointerId) return;
        if (!drag.moved && Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4) return;
        drag.moved = true;
        const dx = e.clientX+drag.dx-x;
        pull = Math.min(1,Math.hypot(dx,e.clientY+drag.dy-y)/28);
        if (Math.abs(dx)>3) {
            if (drag.sign && drag.sign!==Math.sign(dx)) drag.swings++;
            drag.sign = Math.sign(dx);
            if (drag.swings>=3) sparkleUntil = performance.now()+1000;
        }
        tilt = reduced.matches ? 0 : clamp((e.clientX+drag.dx-x)*1.6,-40,40);
        x = e.clientX+drag.dx; y = e.clientY+drag.dy;
        mode = 'held'; support = null;
    });
    function release(e) {
        if (!drag || drag.id !== e.pointerId) return;
        suppressClick = drag.moved;
        if (drag.moved) {
            fall(); restUntil = 0;
            if (reduced.matches) land(null,layer.clientHeight-2);
        }
        drag = null;
        if (button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
    }
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',release);
    button.addEventListener('click', e => {
        if (!suppressClick || !e.detail) happyUntil = performance.now()+1800;
        suppressClick = false;
    });
    toggle.addEventListener('click', () => {
        enabled = !enabled;
        try { localStorage.setItem('studio-cat', enabled ? 'on' : 'off'); } catch {}
        sync();
    });
    const observer = new MutationObserver(sync);
    observer.observe(modal, {attributes:true, attributeFilter:['class']});
    observer.observe(viewer, {attributes:true, attributeFilter:['open']});
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    toggle.hidden = false;
    sync();
})();
