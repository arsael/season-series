import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Search, Plus, Check, X, Bookmark, Play, Star, ChevronDown, ChevronLeft, ChevronRight, Film, SlidersHorizontal, ThumbsUp, ThumbsDown, LogOut, UserRound, Library, Clapperboard, Pencil, LoaderCircle, RotateCcw, CircleCheck, AlertCircle } from 'lucide-react';
import { api } from './api';
import '@fontsource-variable/manrope';
import './style.css';

const statuses={planned:'Буду смотреть',watching:'Смотрю',completed:'Просмотрено',dropped:'Не досмотрел'};
const statusIcons={planned:Bookmark,watching:Play,completed:Check,dropped:X};
const plural=(n,one,two,many)=>`${n} ${n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?two:many}`;
const routeNow=()=>location.hash.slice(1)||'catalog';
const go=route=>{location.hash=route;};

function Modal({title,onClose,children,wide=false}){
  const ref=useRef(null);
  useEffect(()=>{const dialog=ref.current;dialog.showModal();return()=>dialog.close();},[]);
  return <dialog ref={ref} className={`modal ${wide?'modal-wide':''}`} aria-labelledby="modal-title" onCancel={event=>{event.preventDefault();onClose();}} onClick={event=>{if(event.target===ref.current){const bounds=ref.current.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)onClose();}}}><div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Закрыть окно"><X size={21}/></button></div>{children}</dialog>;
}

function Auth({onClose,onSuccess}){
  const [mode,setMode]=useState('login');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function submit(event,demo=false){
    event?.preventDefault();setError('');setBusy(true);
    try{
      const body=demo?{email:'viewer@season.example',password:'SeasonDemo2026!'}:Object.fromEntries(new FormData(event.currentTarget));
      const result=await api(`/auth/${demo?'login':mode}`,{method:'POST',body});
      onSuccess(result.user);onClose();
    }catch(error){setError(error.message);}finally{setBusy(false);}
  }
  return <Modal title={mode==='login'?'С возвращением':'Ваша следующая история'} onClose={onClose}><p className="muted auth-intro">Сохраняйте сериалы, отмечайте просмотренное и собирайте свою коллекцию.</p><div className="segmented"><button className={mode==='login'?'active':''} onClick={()=>{setMode('login');setError('');}}>Войти</button><button className={mode==='register'?'active':''} onClick={()=>{setMode('register');setError('');}}>Создать аккаунт</button></div><form onSubmit={submit} className="form-stack">{mode==='register'&&<label>Имя<input name="name" autoComplete="nickname" required minLength={2} maxLength={60} placeholder="Как к вам обращаться"/></label>}<label>Email<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label><label>Пароль<input name="password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} required minLength={mode==='register'?10:1} maxLength={128} placeholder={mode==='register'?'Не менее 10 символов':'Ваш пароль'}/></label>{error&&<div className="inline-error" role="alert"><AlertCircle size={17}/>{error}</div>}<button disabled={busy} className="button primary full" type="submit">{busy?<LoaderCircle className="spin" size={18}/>:null}{mode==='login'?'Войти в SEASON':'Создать аккаунт'}</button></form><div className="or-line"><span>или просто познакомьтесь</span></div><button className="button secondary full" disabled={busy} onClick={()=>submit(null,true)}>Попробовать демо</button><p className="tiny muted auth-footnote">Демо-профиль общий для посетителей. Для своей коллекции создайте отдельный аккаунт.</p></Modal>;
}

function Poster({show,className=''}){
  const [failed,setFailed]=useState(false);
  return <div className={`poster ${className}`} style={{'--poster-hue':`${(show.id*37)%360}deg`}}>{!failed&&<img src={show.image_url} alt={`Постер сериала «${show.title}»`} loading="lazy" onError={()=>setFailed(true)}/>}<div className="poster-fallback" aria-hidden="true"><Clapperboard size={38}/><span>{show.original_title}</span></div></div>;
}

function SaveMenu({show,onSave,onRemove,onClose}){
  return <div className="save-menu" role="menu" aria-label="Добавить в коллекцию">{Object.entries(statuses).map(([key,label])=>{const Icon=statusIcons[key];return <button key={key} role="menuitem" onClick={()=>{onSave(show,key);onClose();}}><Icon size={16}/>{label}{show.library?.status===key&&<Check size={15} className="menu-check"/>}</button>;})}{show.library&&<><div className="menu-separator"/><button role="menuitem" className="danger-text" onClick={()=>{onRemove(show);onClose();}}><X size={16}/>Убрать из коллекции</button></>}</div>;
}

function ShowCard({show,onSave,onRemove,onAuth,user}){
  const [menu,setMenu]=useState(false);
  const ref=useRef(null);
  useEffect(()=>{if(!menu)return;const outside=event=>{if(!ref.current?.contains(event.target))setMenu(false);};const escape=event=>{if(event.key==='Escape')setMenu(false);};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};},[menu]);
  const Icon=show.library?statusIcons[show.library.status]:Plus;
  return <article className="show-card"><div className="cover-wrap"><a href={`#show/${show.slug}`} className="cover-link" aria-label={`Открыть сериал «${show.title}»`}><Poster show={show}/><div className="cover-shade"/><div className="cover-bottom"><span className="rating"><Star size={12} fill="currentColor"/>{show.rating||'—'}</span><span>{show.age_limit}+</span></div></a><div className="save-wrap" ref={ref}><button aria-expanded={menu} aria-haspopup="menu" aria-label={`${show.library?'Изменить список':'Сохранить'}: ${show.title}`} className={`save-circle ${show.library?'saved':''}`} onClick={()=>user?setMenu(!menu):onAuth()}><Icon size={19}/></button>{menu&&<SaveMenu show={show} onSave={onSave} onRemove={onRemove} onClose={()=>setMenu(false)}/>}</div>{show.library&&<span className="saved-label">{statuses[show.library.status]}</span>}</div><a className="show-title" href={`#show/${show.slug}`}>{show.title}</a><div className="show-subtitle">{show.year}<span>·</span>{show.genres[0]||'Сериал'}</div></article>;
}

function Loading({cards=false}){
  return cards?<div className="show-grid skeletons" aria-label="Загружаем каталог">{Array.from({length:6},(_,i)=><div className="skeleton-card" key={i}><div/><span/><small/></div>)}</div>:<div className="page-loading" role="status"><LoaderCircle className="spin"/>Загружаем историю…</div>;
}

function ErrorState({message,onRetry}){
  return <div className="empty-state" role="alert"><div className="empty-icon"><AlertCircle/></div><h2>Не удалось загрузить</h2><p>{message}</p><button className="button secondary" onClick={onRetry}><RotateCcw size={17}/>Попробовать ещё раз</button></div>;
}

function Catalog({meta,collection,user,onAuth,onSave,onRemove,revision}){
  const initial=new URLSearchParams(location.hash.split('?')[1]||'');
  const [filters,setFilters]=useState({q:initial.get('q')||'',genre:initial.get('genre')||'',sort:'recommended',year:'',rating:''});
  const [debouncedQ,setDebouncedQ]=useState(filters.q);
  const [result,setResult]=useState(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [page,setPage]=useState(1);
  const [retry,setRetry]=useState(0);
  const [stats,setStats]=useState(null);
  const search=useRef(null);
  useEffect(()=>{const timeout=setTimeout(()=>setDebouncedQ(filters.q),220);return()=>clearTimeout(timeout);},[filters.q]);
  useEffect(()=>{setPage(1);},[debouncedQ,filters.genre,filters.year,filters.rating,filters.sort,collection]);
  useEffect(()=>{
    const controller=new AbortController();
    if(collection&&!user){setLoading(false);setResult(null);return()=>controller.abort();}
    const params=new URLSearchParams({q:debouncedQ,genre:filters.genre,sort:filters.sort,year:filters.year,rating:filters.rating,page:String(page),limit:'18',collection:collection||'all'});
    setLoading(true);setError('');
    api(`/catalog?${params}`,{signal:controller.signal}).then(setResult).catch(error=>{if(error.name!=='AbortError')setError(error.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[debouncedQ,filters.genre,filters.sort,filters.year,filters.rating,page,collection,user,revision,retry]);
  useEffect(()=>{if(!collection||!user)return;const c=new AbortController();api('/me/stats',{signal:c.signal}).then(setStats).catch(()=>{});return()=>c.abort();},[collection,user,revision]);
  function filter(key,value){setFilters(previous=>({...previous,[key]:value}));setPage(1);}
  function reset(){setFilters({q:'',genre:'',sort:'recommended',year:'',rating:''});setPage(1);}
  const isDefault=!collection&&!filters.q&&!filters.genre&&!filters.year&&!filters.rating&&page===1;
  const featured=result?.items.find(s=>s.featured)||result?.items[0];
  const mainGenres=['Драма','Фантастика','Триллер','Комедия','Детектив','Фэнтези'].filter(name=>meta?.genres.some(g=>g.name===name));
  if(collection&&!user)return <div className="collection-gate"><div className="eyebrow">ВАША КОЛЛЕКЦИЯ</div><h1>Все истории.<br/><span>На своём месте.</span></h1><p>Сохраняйте то, что хочется посмотреть.<br/>Возвращайтесь к тому, что понравилось.</p><button className="button primary" onClick={onAuth}><Bookmark size={18}/>Собрать свою коллекцию</button><div className="gate-cards" aria-hidden="true"><div/><div/><div/></div></div>;
  return <>
    {!collection&&isDefault&&featured&&<section className="hero"><div className="hero-art" aria-hidden="true"><img className="hero-image" src={featured.image_url} alt=""/><div className="hero-image-vignette"/><span className="hero-vertical">ВКЛЮЧИТЕ ХОРОШУЮ ИСТОРИЮ</span></div><div className="hero-copy"><div className="eyebrow"><span className="lime-line"/>СЕРИАЛ В ФОКУСЕ</div><h1>Работа отдельно.<br/>Жизнь — <em>тоже.</em></h1><div className="hero-meta"><span className="hero-rating"><Star size={14} fill="currentColor"/>{featured.rating}</span><strong>{featured.title}</strong><span>·</span><span>{featured.year}</span><span>·</span><span>{featured.age_limit}+</span></div><p>{featured.summary}</p><div className="hero-actions"><a className="button primary" href={`#show/${featured.slug}`}><Play size={17} fill="currentColor"/>О сериале</a><button className="button glass" onClick={()=>onSave(featured,'planned')}><Plus size={19}/>Буду смотреть</button></div></div><div className="hero-footer"><span><span className="hero-indicator"/>ВЫБОР SEASON</span><span>Истории, которые остаются с вами</span></div></section>}
    {collection&&<><div className="page-intro collection-intro"><div><div className="eyebrow">ЛИЧНОЕ ПРОСТРАНСТВО</div><h1>Моя коллекция<span className="lime-period">.</span></h1><p>Хорошая история всегда под рукой.</p></div><div className="collection-summary"><div><strong>{Object.values(stats?.statuses||{}).reduce((sum,s)=>sum+s.count,0)}</strong><span>в коллекции</span></div><div><strong>{Object.values(stats?.statuses||{}).reduce((sum,s)=>sum+(s.episodes||0),0)}</strong><span>эпизодов позади</span></div></div></div><nav className="collection-tabs" aria-label="Разделы коллекции">{Object.entries(statuses).map(([key,label])=><a href={`#collection/${key}`} className={collection===key?'active':''} key={key}>{label}<span>{stats?.statuses[key]?.count||0}</span></a>)}<a href="#collection/liked" className={collection==='liked'?'active':''}><ThumbsUp size={15}/>Нравится<span>{stats?.liked||0}</span></a></nav></>}
    <section className="catalog-section" aria-labelledby="catalog-title"><div className="catalog-heading"><div><div className="section-label">{collection?'ПОДБОРКА ДЛЯ ВАС':'ВАША СЛЕДУЮЩАЯ ИСТОРИЯ'}</div><h2 id="catalog-title">{collection?(statuses[collection]||'Мне нравится'):'Что посмотрим?'}<span className="result-total">{result?.total??'—'}</span></h2></div><label className="search-box"><Search size={19}/><input ref={search} aria-label="Поиск сериала" type="search" value={filters.q} onChange={event=>filter('q',event.target.value)} placeholder="Название сериала…"/><kbd>⌕</kbd></label></div>
      <div className="filter-bar"><div className="genre-chips"><button className={!filters.genre?'active':''} onClick={()=>filter('genre','')}>Все жанры</button>{mainGenres.map(genre=><button key={genre} className={filters.genre===genre?'active':''} onClick={()=>filter('genre',genre)}>{genre}</button>)}</div><div className="filter-selects"><label className="select-wrap"><span className="sr-only">Минимальный год</span><select aria-label="Минимальный год" value={filters.year} onChange={event=>filter('year',event.target.value)}><option value="">Любой год</option><option value="2023">С 2023</option><option value="2020">С 2020</option><option value="2015">С 2015</option><option value="2010">С 2010</option></select><ChevronDown size={14}/></label><label className="select-wrap"><Star size={14}/><span className="sr-only">Минимальный рейтинг</span><select aria-label="Минимальный рейтинг" value={filters.rating} onChange={event=>filter('rating',event.target.value)}><option value="">Любой рейтинг</option><option value="8">От 8</option><option value="9">От 9</option></select><ChevronDown size={14}/></label></div></div>
      <div className="results-line"><span>{loading?'Ищем подходящие истории…':plural(result?.total||0,'сериал','сериала','сериалов')}{filters.genre?` · ${filters.genre}`:''}</span><label className="sort-select"><SlidersHorizontal size={14}/><select aria-label="Сортировка" value={filters.sort} onChange={event=>filter('sort',event.target.value)}><option value="recommended">Выбор SEASON</option><option value="rating">По рейтингу</option><option value="newest">Сначала новые</option><option value="title">По названию</option></select><ChevronDown size={13}/></label></div>
      {error?<ErrorState message={error} onRetry={()=>setRetry(retry+1)}/>:loading?<Loading cards/>:!result?.items.length?<div className="empty-state"><div className="empty-icon">{collection?<Bookmark/>:<Search/>}</div><h2>{collection&&!filters.q&&!filters.genre?'Здесь начинается ваша подборка':'История пока не нашлась'}</h2><p>{collection&&!filters.q&&!filters.genre?'Добавьте сериал из каталога — и он появится здесь.':'Попробуйте другое название или измените фильтры.'}</p>{collection&&!filters.q&&!filters.genre?<a className="button secondary" href="#catalog">Открыть каталог</a>:<button className="button secondary" onClick={reset}>Сбросить фильтры</button>}</div>:<div className="show-grid">{result.items.map(show=><ShowCard key={show.id} {...{show,onSave,onRemove,onAuth,user}}/>)}</div>}
      {result?.total>result?.limit&&<div className="pagination"><button className="button secondary" disabled={page===1} onClick={()=>{setPage(page-1);document.getElementById('catalog-title').scrollIntoView();}}><ChevronLeft size={17}/>Назад</button><span>{page} / {Math.ceil(result.total/result.limit)}</span><button className="button secondary" disabled={page>=Math.ceil(result.total/result.limit)} onClick={()=>{setPage(page+1);document.getElementById('catalog-title').scrollIntoView();}}>Дальше<ChevronRight size={17}/></button></div>}
    </section><div className="catalog-bottom"><span className="small-wordmark">SEASON<span>®</span></span><p>Лучший план на вечер —<br/>хорошая история.</p><button className="text-button" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>В начало<ChevronDown className="up-chevron" size={16}/></button></div>
  </>;
}

function Detail({slug,user,onAuth,onSave,onRemove,onReaction,revision}){
  const [show,setShow]=useState(null);
  const [error,setError]=useState('');
  const [season,setSeason]=useState(1);
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState('');
  const [savedNote,setSavedNote]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{const c=new AbortController();setError('');api(`/shows/${slug}`,{signal:c.signal}).then(show=>{setShow(show);setNote(show.library?.note||'');}).catch(error=>{if(error.name!=='AbortError')setError(error.message);});return()=>c.abort();},[slug,user,revision,retry]);
  useEffect(()=>{setShow(null);setSeason(1);window.scrollTo(0,0);},[slug]);
  if(error)return <ErrorState message={error} onRetry={()=>setRetry(retry+1)}/>;
  if(!show)return <Loading/>;
  const selected=show.seasons.find(s=>s.number===season)||show.seasons[0];
  const offset=show.seasons.filter(s=>s.number<(selected?.number||1)).reduce((sum,s)=>sum+s.episodes.length,0);
  const progress=show.library?.progress||0;
  async function action(work){if(!user){onAuth();return;}setBusy(true);try{await work();}catch{}finally{setBusy(false);}}
  return <><a className="back-link" href="#catalog"><ChevronLeft size={17}/>В каталог</a><section className="detail-top"><div className="detail-poster"><Poster show={show}/><a href={show.source_url} target="_blank" rel="noreferrer" className="source-link">Сведения о сериале · TVmaze</a></div><div className="detail-copy"><div className="eyebrow">{show.status==='ended'?'ЗАВЕРШЁННАЯ ИСТОРИЯ':show.status==='upcoming'?'СКОРО НА ЭКРАНАХ':'ИСТОРИЯ ПРОДОЛЖАЕТСЯ'}</div><h1>{show.title}</h1><p className="original-title">{show.original_title}</p><div className="detail-meta"><span className="hero-rating"><Star size={15} fill="currentColor"/>{show.rating||'—'}</span><span>{show.year}</span><span>{plural(show.season_count,'сезон','сезона','сезонов')}</span><span>~{show.runtime} мин</span><span className="age-badge">{show.age_limit}+</span></div><div className="detail-genres">{show.genres.map(genre=><a key={genre} href={`#catalog?genre=${encodeURIComponent(genre)}`}>{genre}</a>)}</div><p className="detail-summary">{show.summary}</p><div className="detail-actions"><label className="button primary status-select"><Bookmark size={17}/><select aria-label="Статус в моей коллекции" value={show.library?.status||''} disabled={busy} onChange={event=>action(()=>onSave(show,event.target.value))}><option value="" disabled>В мою коллекцию</option>{Object.entries(statuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select><ChevronDown size={17}/></label><button aria-pressed={show.reaction===1} aria-label="Мне нравится" className={`reaction-button ${show.reaction===1?'active':''}`} disabled={busy} onClick={()=>action(()=>onReaction(show,show.reaction===1?0:1))}><ThumbsUp size={20}/></button><button aria-pressed={show.reaction===-1} aria-label="Мне не нравится" className={`reaction-button ${show.reaction===-1?'active':''}`} disabled={busy} onClick={()=>action(()=>onReaction(show,show.reaction===-1?0:-1))}><ThumbsDown size={20}/></button>{show.library&&<button className="icon-button remove-library" aria-label="Убрать из коллекции" disabled={busy} onClick={()=>action(()=>onRemove(show))}><X size={19}/></button>}</div>{show.library&&<div className="progress-block"><div><span>Ваш прогресс</span><strong>{progress} из {show.episode_count} эпизодов</strong></div><div className="progress-track"><span style={{width:`${show.episode_count?Math.min(100,progress/show.episode_count*100):0}%`}}/></div></div>}<div className="detail-facts"><div><span>Год начала</span><strong>{show.year}</strong></div><div><span>Сезонов</span><strong>{show.season_count}</strong></div><div><span>Эпизодов в каталоге</span><strong>{show.episode_count}</strong></div></div></div></section>
    <div className="detail-lower"><section className="episodes-section"><div className="section-label">ЕЩЁ ОДНА СЕРИЯ?</div><h2>По сезонам</h2><div className="season-tabs" role="tablist" aria-label="Сезоны">{show.seasons.map(s=><button role="tab" aria-selected={selected?.number===s.number} key={s.number} className={selected?.number===s.number?'active':''} onClick={()=>setSeason(s.number)}>Сезон {s.number}<span>{s.episodes.length}</span></button>)}</div><div className="episode-list" role="tabpanel" aria-label={`Сезон ${selected?.number}`}>{selected?.episodes.map((episode,index)=>{const viewed=offset+index+1<=progress;return <button key={episode.id} className={`episode-row ${viewed?'viewed':''}`} disabled={busy} onClick={()=>action(()=>onSave(show,'watching',{progress:viewed?offset+index:offset+index+1}))} aria-label={`${viewed?'Отменить просмотр до':'Отметить просмотр до'} серии ${episode.number}: ${episode.name}`}><span className="episode-number">{String(episode.number).padStart(2,'0')}</span><div><strong>{episode.name}</strong><span>{new Date(episode.airdate).toLocaleDateString('ru-RU',{year:'numeric',month:'short',day:'numeric'})} · {episode.runtime} мин</span></div><span className="episode-check">{viewed?<Check size={17}/>:<Plus size={17}/>}</span></button>;})}</div><p className="muted tiny">Отметка серии сохраняет просмотр до неё включительно.</p></section><aside className="note-panel"><div className="section-label">НА ПАМЯТЬ</div><h2>Личная заметка</h2><p>Что зацепило, на чём остановились или с кем хочется посмотреть.</p><label><span className="sr-only">Заметка о сериале</span><textarea value={note} onChange={event=>{setNote(event.target.value);setSavedNote(false);}} maxLength={500} placeholder="Здесь будет ваша заметка…" rows={6}/></label><div className="note-footer"><span>{note.length}/500</span><button className="button secondary" disabled={busy} onClick={()=>action(async()=>{await onSave(show,show.library?.status||'planned',{note});setSavedNote(true);})}>{savedNote?<><Check size={15}/>Сохранено</>:'Сохранить'}</button></div><div className="privacy-note"><UserRound size={16}/><span>Заметка доступна только в вашем аккаунте.</span></div></aside></div>
  </>;
}

function Editor({user,onAuth,revision,onChanged}){
  const [shows,setShows]=useState(null);const [error,setError]=useState('');const [edit,setEdit]=useState(null);const [busy,setBusy]=useState(false);
  useEffect(()=>{if(user?.role!=='editor')return;const c=new AbortController();api('/editor/shows',{signal:c.signal}).then(data=>setShows(data.items)).catch(e=>{if(e.name!=='AbortError')setError(e.message);});return()=>c.abort();},[user,revision]);
  if(!user)return <div className="empty-state"><h1>Редакторская</h1><p>Войдите в аккаунт редактора каталога.</p><button className="button primary" onClick={onAuth}>Войти</button></div>;
  if(user.role!=='editor')return <div className="empty-state"><div className="empty-icon"><UserRound/></div><h1>Здесь работают редакторы</h1><p>Ваш аккаунт позволяет собирать коллекцию и оценивать сериалы.</p><a className="button secondary" href="#catalog">В каталог</a></div>;
  async function save(event){event.preventDefault();setBusy(true);setError('');try{const body=Object.fromEntries(new FormData(event.currentTarget));body.age_limit=Number(body.age_limit);await api(`/editor/shows/${edit.id}`,{method:'PATCH',body});setEdit(null);onChanged('Карточка обновлена');}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <><div className="page-intro"><div className="eyebrow">ЗА КАДРОМ</div><h1>Редакторская<span className="lime-period">.</span></h1><p>Точные названия и хорошие описания помогают находить истории.</p></div>{error&&!edit&&<div className="inline-error" role="alert">{error}</div>}{!shows?<Loading/>:<div className="editor-table"><div className="editor-row editor-head"><span>Сериал</span><span>Год</span><span>Возраст</span><span>Действие</span></div>{shows.map(show=><div key={show.id} className="editor-row"><div className="editor-title"><img src={show.image_url} alt=""/><div><strong>{show.title}</strong><span>{show.original_title}</span></div></div><span>{show.year}</span><span>{show.age_limit}+</span><button className="button secondary" onClick={()=>{setEdit(show);setError('');}}><Pencil size={15}/>Изменить</button></div>)}</div>}{edit&&<Modal title="Редактировать сериал" onClose={()=>setEdit(null)} wide><form className="form-stack" onSubmit={save}><label>Название<input name="title" defaultValue={edit.title} required maxLength={120}/></label><label>Описание<textarea name="summary" defaultValue={edit.summary} required minLength={20} maxLength={2000} rows={6}/></label><label>Возрастной рейтинг<select name="age_limit" defaultValue={edit.age_limit}>{[0,6,12,16,18].map(age=><option key={age} value={age}>{age}+</option>)}</select></label>{error&&<div className="inline-error" role="alert">{error}</div>}<div className="modal-actions"><button className="button secondary" type="button" onClick={()=>setEdit(null)}>Отмена</button><button className="button primary" disabled={busy}>{busy?<LoaderCircle className="spin" size={17}/>:<Check size={17}/>}Сохранить изменения</button></div></form></Modal>}</>;
}

function App(){
  const [route,setRoute]=useState(routeNow);
  const [user,setUser]=useState(null);
  const [sessionReady,setSessionReady]=useState(false);
  const [meta,setMeta]=useState(null);
  const [auth,setAuth]=useState(false);
  const [profile,setProfile]=useState(false);
  const [revision,setRevision]=useState(0);
  const [toast,setToast]=useState(null);
  const toastTimer=useRef(null);
  useEffect(()=>{const handler=()=>{setRoute(routeNow());setProfile(false);window.scrollTo(0,0);};window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler);},[]);
  useEffect(()=>{const c=new AbortController();api('/session',{signal:c.signal}).then(data=>setUser(data.user)).catch(()=>{}).finally(()=>{if(!c.signal.aborted)setSessionReady(true);});api('/meta',{signal:c.signal}).then(setMeta).catch(()=>{});return()=>c.abort();},[]);
  useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
  function notify(message,error=false){setToast({message,error});clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(null),4200);}
  const changed=message=>{setRevision(v=>v+1);notify(message);};
  const mutate=async(work,message)=>{if(!user){setAuth(true);return;}try{await work();changed(message);}catch(error){if(error.status===401){setUser(null);setAuth(true);}notify(error.message,true);throw error;}};
  const save=(show,status,extra={})=>mutate(()=>api(`/me/library/${show.id}`,{method:'PUT',body:{status,...extra}}),extra.note!==undefined?'Заметка сохранена':extra.progress!==undefined?'Прогресс обновлён':`«${show.title}» · ${statuses[status].toLowerCase()}`);
  const remove=show=>mutate(()=>api(`/me/library/${show.id}`,{method:'DELETE',body:{}}),'Сериал убран из коллекции');
  const reaction=(show,value)=>mutate(()=>api(`/me/reactions/${show.id}`,{method:'PUT',body:{value}}),value===1?'Сохранили: вам нравится':value===-1?'Сохранили: вам не нравится':'Оценка убрана');
  async function logout(){try{await api('/auth/logout',{method:'POST',body:{}});setUser(null);setProfile(false);setRevision(v=>v+1);notify('Вы вышли из аккаунта');}catch(e){notify(e.message,true);}}
  const collection=route.startsWith('collection/')?route.split('/')[1]:null;
  const detail=route.startsWith('show/');
  return <><a className="skip-link" href="#main" onClick={event=>{event.preventDefault();document.getElementById('main').focus();}}>Перейти к содержимому</a><header className="site-header"><div className="header-inner"><a href="#catalog" className="wordmark" aria-label="SEASON — главная"><span className="brand-symbol">s</span>SEASON<span className="brand-dot">.</span></a><nav className="main-nav" aria-label="Основная навигация"><a href="#catalog" className={!collection&&route!=='editor'?'active':''}>Каталог</a><a href="#collection/planned" className={collection?'active':''}>Моя коллекция</a>{user?.role==='editor'&&<a href="#editor" className={route==='editor'?'active':''}>Редакторская</a>}</nav><div className="header-right"><span className="header-motto">ONE MORE GOOD STORY</span>{user?<div className="profile-wrap"><button className="profile-button" aria-expanded={profile} onClick={()=>setProfile(!profile)}><span className="avatar">{user.name.slice(0,1).toUpperCase()}</span><span>{user.name}</span><ChevronDown size={14}/></button>{profile&&<div className="profile-menu"><strong>{user.name}</strong><span>{user.email}</span><button onClick={logout}><LogOut size={16}/>Выйти</button></div>}</div>:<button className="button header-login" onClick={()=>setAuth(true)}><UserRound size={16}/>Войти</button>}</div></div></header><main id="main" tabIndex={-1} className="main-container">{!sessionReady?<Loading/>:detail?<Detail slug={route.slice(5)} {...{user,revision}} onAuth={()=>setAuth(true)} onSave={save} onRemove={remove} onReaction={reaction}/>:route==='editor'?<Editor {...{user,revision}} onAuth={()=>setAuth(true)} onChanged={changed}/>:<Catalog key={collection?'collection':`catalog-${location.hash.split('?')[1]||''}`} {...{meta,collection,user,revision}} onAuth={()=>setAuth(true)} onSave={(...args)=>{save(...args)?.catch(()=>{});}} onRemove={(...args)=>{remove(...args)?.catch(()=>{});}}/>}</main><footer className="site-footer"><div><span>© {new Date().getFullYear()} SEASON</span><span className="footer-separator"/>Найдите свою следующую историю</div><div><a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">Данные и изображения: TVmaze</a><button onClick={()=>go('catalog')}>Каталог</button></div></footer>{auth&&<Auth onClose={()=>setAuth(false)} onSuccess={user=>{setUser(user);setRevision(v=>v+1);notify(`Хорошего просмотра, ${user.name}`);}}/>}{toast&&<div className={`toast ${toast.error?'error':''}`} role="status">{toast.error?<AlertCircle size={18}/>:<CircleCheck size={18}/>}<span>{toast.message}</span><button aria-label="Закрыть уведомление" onClick={()=>setToast(null)}><X size={15}/></button></div>}</>;
}

createRoot(document.getElementById('root')).render(<App/>);
