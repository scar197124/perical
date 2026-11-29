let STORIES=[];let selected=0;let filtered=[];let scope=[];let editionLabelMap=new Map();let editionRankMap=new Map();let activeFilter='All';let archiveFilters={edition:'All',category:'All',location:'All'};
const PAGE=document.body.dataset.page||'home';
const $=s=>document.querySelector(s);
const esc=(s='')=>String(s).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
const unique=(arr,key)=>[...new Set(arr.map(s=>s[key]).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b)));
const currentEdition=s=>s.isCurrent===true;
const archiveEdition=s=>s.edition||s.editionDate||'Unlabelled edition';
const ordinal=n=>{const words=['First','Second','Third','Fourth','Fifth','Sixth'];return words[n-1]||`${n}th`;};
function buildEditionLabels(arr){editionLabelMap=new Map();editionRankMap=new Map();const dates=new Map();const firstIndex=new Map();arr.forEach((s,index)=>{const raw=archiveEdition(s),date=s.editionDate||String(raw).split(' — ')[0];if(!firstIndex.has(raw))firstIndex.set(raw,index);if(!dates.has(date))dates.set(date,[]);if(!dates.get(date).includes(raw))dates.get(date).push(raw);});dates.forEach((raws,date)=>raws.forEach((raw,i)=>editionLabelMap.set(raw,raws.length>1?`${date} — ${ordinal(i+1)} Edition`:raw)));const ordered=[...firstIndex.keys()].sort((a,b)=>editionTimestamp(b)-editionTimestamp(a)||(firstIndex.get(b)-firstIndex.get(a)));ordered.forEach((raw,index)=>editionRankMap.set(raw,index));}
const editionLabel=raw=>editionLabelMap.get(raw)||raw;
const editionTimestamp=value=>{const match=String(value||'').match(/^(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}/);const time=match?Date.parse(match[0]):NaN;return Number.isFinite(time)?time:-Infinity;};
const archiveEditionValues=arr=>[...new Set(arr.map(archiveEdition).filter(Boolean))].sort((a,b)=>(editionRankMap.get(a)??9999)-(editionRankMap.get(b)??9999));
const storyEditionIndex=s=>editionRankMap.get(archiveEdition(s))??9999;
const sortNewestFirst=arr=>arr.map((story,index)=>({story,index})).sort((a,b)=>storyEditionIndex(a.story)-storyEditionIndex(b.story)||a.index-b.index).map(x=>x.story);
function renderReader(story){
  const el=$('#reader');
  el.querySelector('audio')?.pause();
  if(!story){
    el.innerHTML='<p class="empty">Select a story from the display panel.</p>';
    return;
  }
  const category=story.mainCategory||story.category||'Good News';
  const date=editionLabel(story.edition||story.editionDate||'');
  const evidenceBlock=(story.evidence||story.uncertainty)?`
    <div class="reader-takeaways evidence-pair">
      <div class="reader-section takeaway-card">
        <h4>Evidence</h4>
        <p>${esc(story.evidence||'The original source provides the basis for this summary.')}</p>
      </div>
      <div class="reader-section takeaway-card">
        <h4>What remains uncertain</h4>
        <p>${esc(story.uncertainty||'Longer-term effects may change as the story develops.')}</p>
      </div>
    </div>`:'';  
  el.innerHTML=`
    <div class="reader-topline"><span class="story-kicker">${esc(category)}</span><span class="story-position">Story ${selected+1} of ${filtered.length}</span></div>
    <h2>${esc(story.title)}</h2>
    <div class="meta">
      <span class="chip">${esc(story.location||'Global')}</span>
      <span class="chip">${esc(category)}</span>
      <span class="chip">${esc(date)}</span>
    </div>
    ${story.eventContext?`<p class="reader-context">Event and reporting dates: ${esc(story.newsDate)} · Estimated reading time: ${esc(story.estimatedMinutes)} minutes at 140 words per minute.</p>`:''}
    <div class="reader-section story-brief">
      <h4>The story</h4>
      <div class="story-copy"><p>${esc(story.summary||'Story details are being prepared.')}</p></div>
    </div>
    <div class="reader-section story-brief why-it-matters">
      <h4>Why it matters</h4>
      <div class="story-copy"><p>${esc(story.why||'This story shows how a practical act can create value beyond the moment itself.')}</p></div>
    </div>
    ${evidenceBlock}
    <div class="reader-takeaways">
      <div class="reader-section takeaway-card">
        <h4>Ripple effect</h4>
        <p>${esc(story.ripple||'Its impact may extend into communities, future decisions, and related work.')}</p>
      </div>
      <div class="reader-section takeaway-card">
        <h4>Closing thought</h4>
        <p>${esc(story.closingThought||story.why||'A meaningful moment can continue to matter long after the story ends.')}</p>
      </div>
    </div>
    <a class="source" style="display:block;color:inherit;text-decoration:none" href="${esc(story.sourceUrl||'#')}" target="_blank" rel="noopener noreferrer">
      <span class="story-kicker">Read the original story</span>
      <strong style="display:block;color:var(--text);margin-top:5px;word-break:break-word">${esc(story.source||'View original source')} ↗</strong>
    </a>
    ${(story.additionalSources||[]).map(s=>`<a class="source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)} ↗</a>`).join('')}`;
}
function selectStory(index){selected=index;renderReader(filtered[index]);document.querySelectorAll('.story-btn').forEach((b,i)=>b.classList.toggle('active',i===index));}
function renderList(){
  const list=$('#storyList');if(!list)return;
  if(!filtered.length){
    list.innerHTML=`<div class="empty-state"><strong>${PAGE==='home'?'The next Perical edition is being prepared.':'No stories match these filters.'}</strong><span>${PAGE==='home'?'New stories added here will remain Home-only until the following edition.':'Try another category, location, or edition.'}</span></div>`;
    $('#count').textContent='0 stories';
    const wheelCount=$('#wheelResults');if(wheelCount)wheelCount.textContent='0 stories';
    renderReader(null);updateMobileDock();return;
  }
  selected=Math.min(selected,Math.max(0,filtered.length-1));list.innerHTML=filtered.map((s,i)=>`<button class="story-btn ${i===selected?'active':''}" data-i="${i}"><strong>${esc(s.title)}</strong><span>${esc(s.mainCategory||s.category)} · ${esc(s.location)}</span><small>${esc(editionLabel(s.edition||s.editionDate||'Perical archive'))}</small></button>`).join('');list.querySelectorAll('button').forEach(b=>b.onclick=()=>{selectStory(+b.dataset.i);if(matchMedia('(max-width:560px)').matches){showMobileDock();document.querySelector('.reader-panel')?.scrollIntoView({behavior:'smooth',block:'start'});}});$('#count').textContent=`${filtered.length} ${filtered.length===1?'story':'stories'}`;const wheelCount=$('#wheelResults');if(wheelCount)wheelCount.textContent=`${filtered.length} ${filtered.length===1?'story':'stories'}`;renderReader(filtered[selected]);updateMobileDock();}
function applyArchiveFilters(){
  filtered=sortNewestFirst(scope.filter(s=>
    (archiveFilters.edition==='All'||archiveEdition(s)===archiveFilters.edition)&&
    (archiveFilters.category==='All'||(s.mainCategory||s.category)===archiveFilters.category)&&
    (archiveFilters.location==='All'||s.location===archiveFilters.location)
  ));
  activeFilter=archiveFilters.edition==='All'?'All':archiveFilters.edition;
  selected=0;renderList();
}
function applyFilter(value){
  activeFilter=value;
  if(!value||value==='All')filtered=sortNewestFirst(scope);
  else if(PAGE==='categories')filtered=sortNewestFirst(scope.filter(s=>(s.mainCategory||s.category)===value));
  else if(PAGE==='location')filtered=sortNewestFirst(scope.filter(s=>s.location===value));
  else if(PAGE==='genre')filtered=sortNewestFirst(scope.filter(s=>s.genre===value));
  else filtered=sortNewestFirst(scope);
  selected=0;renderList();
  document.querySelectorAll('[data-browse-value]').forEach(b=>{
    const on=b.dataset.browseValue===value;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
  });
  const locationSelect=$('#locationSelect');if(locationSelect&&locationSelect.value!==value)locationSelect.value=value;
  const categorySelect=$('#categorySelect');if(categorySelect&&categorySelect.value!==value)categorySelect.value=value;
}
function setupArchiveFilters(){
  const t=$('#toolbar');if(!t)return;
  const editions=archiveEditionValues(scope);
  const categories=unique(scope,'mainCategory');
  const locations=unique(scope,'location');
  const editionOptions=['<option value="All">All archived editions</option>',...editions.map(v=>`<option value="${esc(v)}">${esc(editionLabel(v))}</option>`)].join('');
  const categoryOptions=['<option value="All">All categories</option>',...categories.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`)].join('');
  const locationOptions=['<option value="All">All locations</option>',...locations.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`)].join('');
  t.className='archive-browser';
  t.innerHTML=`<div class="archive-filter-grid">
    <label for="editionSelect"><span>Edition</span><select id="editionSelect">${editionOptions}</select></label>
    <label for="archiveCategorySelect"><span>Category</span><select id="archiveCategorySelect">${categoryOptions}</select></label>
    <label for="archiveLocationSelect"><span>Location</span><select id="archiveLocationSelect">${locationOptions}</select></label>
  </div>`;
  archiveFilters={edition:'All',category:'All',location:'All'};activeFilter='All';
  $('#editionSelect').addEventListener('change',e=>{archiveFilters.edition=e.target.value;applyArchiveFilters();});
  $('#archiveCategorySelect').addEventListener('change',e=>{archiveFilters.category=e.target.value;applyArchiveFilters();});
  $('#archiveLocationSelect').addEventListener('change',e=>{archiveFilters.location=e.target.value;applyArchiveFilters();});
}
function setupCategoryBrowser(){
  const t=$('#toolbar');if(!t)return;
  const values=unique(scope,'mainCategory');
  const options=['<option value="All">All categories</option>',...values.map(v=>`<option value="${esc(v)}">${esc(v)} · ${scope.filter(s=>(s.mainCategory||s.category)===v).length}</option>`)].join('');
  t.className='category-selector';
  t.innerHTML=`<label for="categorySelect"><span>Categories</span><select id="categorySelect">${options}</select></label>`;
  t.querySelector('select').addEventListener('change',e=>applyFilter(e.target.value));
}
function setupLocationBrowser(){
  const t=$('#toolbar');if(!t)return;
  const values=unique(scope,'location');
  const options=['<option value="All">All locations</option>',...values.map(v=>`<option value="${esc(v)}">${esc(v)} · ${scope.filter(s=>s.location===v).length}</option>`)].join('');
  t.className='location-browser';
  t.innerHTML=`<div class="browse-heading"><span>Browse locations</span><small>Alphabetical places</small></div><label for="locationSelect" class="location-select-label"><span>Location</span><select id="locationSelect">${options}</select></label>`;
  t.querySelector('select').addEventListener('change',e=>applyFilter(e.target.value));
}

function setupGenreBrowser(){
  const t=$('#toolbar');if(!t)return;
  const values=unique(scope,'genre');
  const options=['<option value="All">All genres</option>',...values.map(v=>`<option value="${esc(v)}">${esc(v)} · ${scope.filter(s=>s.genre===v).length}</option>`)].join('');
  t.className='category-selector';
  t.innerHTML=`<label for="genreSelect"><span>Genre</span><select id="genreSelect">${options}</select></label>`;
  t.querySelector('select').addEventListener('change',e=>applyFilter(e.target.value));
}

function setupToolbar(){
  const t=$('#toolbar');if(!t)return;
  if(PAGE==='archive'){setupArchiveFilters();return;}
  if(PAGE==='categories'){setupCategoryBrowser();return;}
  if(PAGE==='location'){setupLocationBrowser();return;}
  if(PAGE==='genre'){setupGenreBrowser();return;}
  t.remove();
}
function setupMobileDock(){
  if(PAGE==='home')return;
  if(document.querySelector('.mobile-selector-dock'))return;
  const dock=document.createElement('div');dock.className='mobile-selector-dock';dock.setAttribute('aria-label','Mobile story controls');
  dock.innerHTML='<button type="button" data-dock="previous" aria-label="Previous story">‹</button><button type="button" class="dock-label" data-dock="selector">Stories</button><button type="button" data-dock="next" aria-label="Next story">›</button>';
  document.body.appendChild(dock);
  dock.querySelector('[data-dock="previous"]').onclick=()=>{if(filtered.length){selectStory((selected-1+filtered.length)%filtered.length);updateMobileDock();}};
  dock.querySelector('[data-dock="next"]').onclick=()=>{if(filtered.length){selectStory((selected+1)%filtered.length);updateMobileDock();}};
  dock.querySelector('[data-dock="selector"]').onclick=()=>{const target=$('#toolbar')?.children.length?$('#toolbar'):$('#storyList');target?.scrollIntoView({behavior:'smooth',block:'start'});};
}
function updateMobileDock(){const label=document.querySelector('.mobile-selector-dock .dock-label');if(!label)return;const group=activeFilter==='All'?(PAGE==='home'?'Current Edition':PAGE==='archive'?'All Editions':PAGE==='categories'?'All Categories':PAGE==='genre'?'All Genres':'All Locations'):(PAGE==='archive'?editionLabel(activeFilter):activeFilter);label.textContent=`${group} · ${selected+1}/${Math.max(filtered.length,1)}`;}
function showMobileDock(){if(PAGE==='home')return;setupMobileDock();document.body.classList.add('mobile-reading');updateMobileDock();}
function updateStats(){
  const current=STORIES.filter(currentEdition).length;
  const archived=STORIES.filter(s=>!currentEdition(s)).length;
  const categories=unique(STORIES,'mainCategory').length;
  const locations=unique(STORIES,'location').length;
  document.querySelectorAll('[data-stat="current"]').forEach(el=>el.textContent=current);
  document.querySelectorAll('[data-stat="archive"]').forEach(el=>el.textContent=archived);
  const title=document.querySelector('.page-title');
  if(title&&!title.querySelector('.edition-metrics')){
    const metrics=document.createElement('div');
    metrics.className='edition-metrics';
    metrics.innerHTML=`<span><b>${PAGE==='home'?current:PAGE==='archive'?archived:STORIES.length}</b>${PAGE==='home'?'Current stories':PAGE==='archive'?'Archived stories':'Stories available'}</span><span><b>${categories}</b>Editorial categories</span><span><b>${locations}</b>Places represented</span><span class="editorial-note">Evidence-led stories of people, nature, science, and progress.</span>`;
    title.appendChild(metrics);
  }
}
const bootStories=()=>{
  const data=window.PERICLE_STORIES || window.STORIES;
  STORIES=Array.isArray(data)?data:[];buildEditionLabels(STORIES);
  if(!STORIES.length){
    const reader=$('#reader');
    if(reader)reader.innerHTML='<p class="empty">No story records were found in the embedded data.</p>';
    return;
  }
  scope=PAGE==='home'?STORIES.filter(currentEdition):['archive','categories','location','genre'].includes(PAGE)?STORIES.filter(s=>!currentEdition(s)):STORIES;
  scope=sortNewestFirst(scope);
  filtered=[...scope];
  setupToolbar();
  if(PAGE==='archive')applyArchiveFilters();else applyFilter('All');
  updateStats();setupMobileDock();updateMobileDock();
};
bootStories();

// v11.2 unified active navigation
document.querySelectorAll('.nav a[data-nav]').forEach(a=>{if(a.dataset.nav===PAGE)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});

// Keep edition and individual story recordings from speaking over each other.
document.addEventListener("play", event => {
  if (!(event.target instanceof HTMLAudioElement)) return;
  document.querySelectorAll("audio").forEach(audio => { if (audio !== event.target) audio.pause(); });
}, true);

// Saved playback preferences stay local to the listener's device.
const OCTOBER_20_CHAPTERS=[{"id": "good-oct20-001", "title": "A Texas Barber Returned Every Dollar of $128,514 Found at an ATM", "start": 5.99}, {"id": "good-oct20-002", "title": "After a Lightning Emergency, a Couple Celebrates a Future Together", "start": 111.53}, {"id": "good-oct20-003", "title": "A Retired Oregon Couple Receives a New Heating and Cooling System", "start": 219.49}, {"id": "good-oct20-004", "title": "A Teen’s Cycling Project Connects Families With Bikes and Lessons", "start": 324.21}, {"id": "good-oct20-005", "title": "Moviegoers Raise $146,000 for a Longtime Theater Worker", "start": 431.49}, {"id": "good-oct20-006", "title": "Jersey Expands Protection for Its Underwater Habitats", "start": 535.81}, {"id": "good-oct20-007", "title": "Mozambique Gives Mount Mabu a Community Conservation Future", "start": 637.99}, {"id": "good-oct20-008", "title": "American Prairie’s Free-Roaming Bison Herd Passes 1,000", "start": 745.87}, {"id": "good-oct20-009", "title": "Aldabra’s Giant Tortoise Survey Establishes an Encouraging Baseline", "start": 855.95}, {"id": "good-oct20-010", "title": "Three New National Parks Protect Victoria’s Central-West Forests", "start": 967.41}, {"id": "good-oct20-011", "title": "A Saudi Solar Park Becomes a Shelter for Sand Gazelles", "start": 1080.37}, {"id": "good-oct20-012", "title": "Chinese Artists and The Met Collaborate to Study a Historic Mural", "start": 1192.75}, {"id": "good-oct20-013", "title": "Perseverance Sets a New Distance Record on Another World", "start": 1302.75}, {"id": "good-oct20-014", "title": "NASA and JAXA Join Forces to Investigate Mars’ Moons", "start": 1412.07}, {"id": "good-oct20-015", "title": "NASA Invites All Ages to Its Space Apps Challenge", "start": 1521.67}];
document.querySelectorAll('.edition-narration').forEach(section=>{
  const audio=section.querySelector('audio');
  if(!audio)return;
  const speed=section.querySelector('[id^="narration-speed"]');
  const status=section.querySelector('[id^="narration-progress"]');
  const chapterSelect=section.querySelector('[id^="narration-story"]');
  const edition=audio.closest('.edition-narration')?.dataset.edition||(PAGE==='home'?'2026-10-29':'2026-10-20');
  const revision=section.dataset.audioRevision;
  const positionKey=`perical:edition:${edition}:position${revision?`:${revision}`:''}`;
  const modeKey=`perical:edition:${edition}:selection`;
  const speedKey='perical:narration:speed';
  const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
  const write=(key,value)=>{try{localStorage.setItem(key,String(value));}catch{}};
  const format=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
  const chapters=edition==='2026-11-27'&&window.PERICLE_NOVEMBER_27_CHAPTERS
    ?window.PERICLE_NOVEMBER_27_CHAPTERS
    :edition==='2026-11-14'&&window.PERICAL_AUDIO_CHAPTERS?window.PERICAL_AUDIO_CHAPTERS:OCTOBER_20_CHAPTERS;
  let selection=read(modeKey)||'full';
  if(!chapters.some(c=>c.id===selection))selection='full';
  let rate=Number(read(speedKey));
  if(![.75,.85,1,1.15].includes(rate))rate=.85;
  speed.value=String(rate);
  audio.preservesPitch=true;audio.defaultPlaybackRate=rate;audio.playbackRate=rate;
  speed.addEventListener('change',()=>{rate=Number(speed.value);audio.defaultPlaybackRate=rate;audio.playbackRate=rate;write(speedKey,rate);});
  const label=section.querySelector('label[for^="narration-story"]');
  if(label)label.textContent='Listen to';
  chapterSelect.innerHTML='<option value="full">Full edition</option>'+chapters.map((chapter,index)=>`<option value="${esc(chapter.id)}">${index+1}. ${esc(chapter.title)}</option>`).join('');
  chapterSelect.value=selection;
  const bounds=()=>{
    const i=chapters.findIndex(c=>c.id===selection);
    return i<0?{start:0,end:audio.duration}:{start:chapters[i].start,end:chapters[i].end??chapters[i+1]?.start??audio.duration};
  };
  let saved=Number(read(positionKey))||0;
  let restored=false;
  if(saved>0)status.textContent=`Your next listen resumes at ${format(saved)}.`;
  const restore=()=>{
    if(restored||!Number.isFinite(audio.duration))return;
    restored=true;
    const b=bounds();
    audio.currentTime=saved>=b.start&&saved<b.end-.1?saved:b.start;
  };
  audio.addEventListener('loadedmetadata',restore);
  audio.addEventListener('canplay',restore);
  const save=()=>{if(!restored&&saved>0)return;write(positionKey,audio.currentTime);};
  chapterSelect.addEventListener('change',()=>{
    audio.pause();selection=chapterSelect.value;write(modeKey,selection);
    saved=bounds().start;write(positionKey,saved);
    if(audio.readyState>=1){restored=true;audio.currentTime=saved;}
    else{restored=false;audio.preload='metadata';audio.load();}
    status.textContent=selection==='full'?'Full edition selected. Press play to listen.':'Story selected. Playback stops at the end of this story.';
  });
  audio.addEventListener('play',()=>{
    const b=bounds();
    if(selection!=='full'&&(audio.currentTime<b.start||audio.currentTime>=b.end-.1))audio.currentTime=b.start;
  });
  let lastSave=0;
  audio.addEventListener('timeupdate',()=>{
    const b=bounds();
    if(selection!=='full'&&Number.isFinite(b.end)&&audio.currentTime>=b.end-.05){
      audio.pause();write(positionKey,b.start);status.textContent='Story complete. Press play to replay, or choose another story.';return;
    }
    if(Date.now()-lastSave>2000){save();lastSave=Date.now();}
  });
  audio.addEventListener('pause',()=>{save();status.textContent=`Saved at ${format(audio.currentTime)} on this device.`;});
  audio.addEventListener('ended',()=>{write(positionKey,bounds().start);status.textContent=selection==='full'?'Edition complete.':'Story complete.';});
  window.addEventListener('pagehide',save);
  section.querySelector('[id^="narration-restart"]').addEventListener('click',()=>{
    saved=bounds().start;write(positionKey,saved);
    if(audio.readyState>=1){restored=true;audio.currentTime=saved;}
    else{restored=false;audio.preload='metadata';audio.load();}
    status.textContent=selection==='full'?'Back at the beginning.':'Back at the start of this story.';
  });
});
