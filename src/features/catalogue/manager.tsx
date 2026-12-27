'use client';

import { Archive, ArrowUpRight, CalendarDays, CircleCheck, ImagePlus, MapPin, Pencil, Plus, RefreshCw, Search, Shapes, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Checkbox, Dialog, EmptyState, Field, Heading, Notice, PageHeader, Row, Select, Skeleton, Stack, Text, TextArea } from "@/components/portal/ui";
import { CatalogueInput, CatalogueRecord, Resource, StyleImage, celebrationTraditions, recordLabel, resources } from "./contracts";
import { cataloguePhoto, createCatalogue, deactivateCatalogue, listCatalogue, updateCatalogue } from "./client";
import { CelebrationIcon, celebrationIconOptions, isCelebrationIconKey } from "./celebration-icons";
import "./catalogue.css";

const sections = {
  cities: { title:"Cities", singular:"city", detail:"Supported event locations", icon:MapPin },
  celebrations: { title:"Celebrations", singular:"celebration", detail:"Event categories available to customers", icon:CalendarDays },
  services: { title:"Services", singular:"service", detail:"Planning services and recommended selections", icon:Shapes },
  styles: { title:"Themes & styles", singular:"theme", detail:"Visual stories, imagery and styling guidance", icon:Sparkles },
};
type Records = Record<Resource, CatalogueRecord[]>;
type Draft = { id:string; city:string; state:string; name:string; group:string; key:string; iconKey:string; traditionIds:string[]; description:string; details:string; images:StyleImage[]; recommendedFor:string[]; categoryIds:string[]; active:boolean };
const emptyRecords = (): Records => ({cities:[],celebrations:[],services:[],styles:[]});
function makeDraft(resource:Resource, record?:CatalogueRecord):Draft {
  return { id:record?.id ?? "", city:record&&"city" in record?record.city:"",state:record&&"state" in record?record.state:"",
    name:record&&"name" in record?record.name:"",group:record&&"group" in record?record.group:"",key:record&&"key" in record?record.key:"",
    iconKey:record&&"iconKey" in record&&isCelebrationIconKey(record.iconKey)?record.iconKey:"",
    traditionIds:record&&"traditions" in record?(record.traditions??[]).map(item=>item.id):[],
    description:record&&"description" in record?record.description:"",details:record&&"details" in record?record.details.join("\n"):"",
    images:record&&"images" in record?record.images.map(image=>({...image})):resource==="styles"?Array.from({length:4},()=>({url:"",title:"",caption:""})):[],recommendedFor:record&&"recommendedFor" in record?[...record.recommendedFor]:[],
    categoryIds:record&&"categoryIds" in record?[...(record.categoryIds??[])]:[],
    active:record?.active ?? (resource==="cities"||resource==="styles") };
}
const errorText = (error:unknown) => error instanceof Error ? error.message : "Could not complete the catalogue request.";
function inputFor(resource:Resource,draft:Draft,editing:boolean):CatalogueInput {
  if(resource==="cities") return {city:draft.city.trim(),state:draft.state.trim(),active:draft.active};
  if(resource==="celebrations") return {name:draft.name.trim(),group:draft.group.trim(),...(isCelebrationIconKey(draft.iconKey)?{iconKey:draft.iconKey}:{}),traditions:celebrationTraditions.filter(item=>draft.traditionIds.includes(item.id)).map(item=>({...item})),...(!editing&&draft.id.trim()?{id:draft.id.trim()}:{}),active:draft.active};
  if(resource==="services") return {name:draft.name.trim(),group:draft.group.trim(),...(!editing?{key:draft.key.trim()}:{}),recommendedFor:draft.recommendedFor,active:draft.active};
  return {name:draft.name.trim(),description:draft.description.trim(),details:draft.details.split("\n").map(text=>text.trim()).filter(Boolean),
    categoryIds:draft.categoryIds, images:draft.images.map(image=>({url:image.url,title:image.title?.trim()||"",caption:image.caption.trim()})),...(!editing&&draft.id.trim()?{id:draft.id.trim()}:{}),active:draft.active};
}
export function CatalogueManager({ token, initialResource = "styles", embedded = false }: { token?:string; initialResource?:Resource; embedded?:boolean }) {
  const [resource,setResource] = useState<Resource>(initialResource);
  const [records,setRecords] = useState<Records>(emptyRecords);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [feedback,setFeedback] = useState("");
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("all");
  const [selected,setSelected] = useState<CatalogueRecord|null>(null);
  const [draft,setDraft] = useState<Draft|null>(null);
  const [confirm,setConfirm] = useState<CatalogueRecord|null>(null);
  const [working,setWorking] = useState(false);
  const [formError,setFormError] = useState("");
  const transport = {token};
  const refresh=useCallback(async()=>{
    setLoading(true);setError("");
    try {
      const result=await Promise.all(resources.map(async kind=>[kind,await listCatalogue(kind,{token})] as const));
      setRecords(Object.fromEntries(result) as Records);
    } catch(e){setError(errorText(e));} finally{setLoading(false);}
  },[token]);
  useEffect(()=>{void refresh();},[refresh]);
  const entries=records[resource];
  const activeCount=entries.filter(row=>row.active).length;
  const filtered=entries.filter(row=>(filter==="all"||row.active===(filter==="active"))&&(!query.trim()||JSON.stringify(row).toLowerCase().includes(query.trim().toLowerCase())));
  const activeCelebrations=records.celebrations.filter(item=>item.active);
  const celebrationById=new Map(records.celebrations.map(item=>[item.id,item]));
  const photos=Array.from(new Map(records.styles.flatMap(row=>"images" in row?row.images:[]).map(image=>[image.url,image])).values());
  function start(record?:CatalogueRecord){setSelected(record??null);setDraft(makeDraft(resource,record));setFormError("");setFeedback("");}
  function close(){if(!working){setDraft(null);setSelected(null);setFormError("");}}
  function change<K extends keyof Draft>(key:K,value:Draft[K]){setDraft(current=>current?{...current,[key]:value}:current);}
  function changeImage(index:number,image:Partial<StyleImage>){setDraft(current=>current?{...current,images:current.images.map((item,i)=>i===index?{...item,...image}:item)}:current);}
  function merge(row:CatalogueRecord){setRecords(current=>({...current,[resource]:[...current[resource].filter(item=>item.id!==row.id),row].sort((a,b)=>recordLabel(a).localeCompare(recordLabel(b)))}));}
  async function save(){
    if(!draft||working)return;
    setFormError("");
    if(resource==="cities"?(!draft.city.trim()||!draft.state.trim()):(!draft.name.trim()||(resource!=="styles"&&!draft.group.trim()))){setFormError("Complete all required fields.");return;}
    if(resource==="celebrations"&&!selected&&!isCelebrationIconKey(draft.iconKey)){setFormError("Choose a supported celebration icon.");return;}
    const previousTraditionIds=selected&&"traditions" in selected?(selected.traditions??[]).map(item=>item.id):[];
    const traditionsChanged=resource==="celebrations"&&(!selected||JSON.stringify([...previousTraditionIds].sort())!==JSON.stringify([...draft.traditionIds].sort()));
    if(traditionsChanged&&draft.traditionIds.some(id=>!celebrationTraditions.some(item=>item.id===id))){setFormError("Remove unsupported historical traditions before changing this metadata.");return;}
    if(resource==="services"&&!selected&&!draft.key.trim()){setFormError("A stable service key is required.");return;}
    const galleryChanged = resource==="styles" && (!selected || !("images" in selected) || JSON.stringify(selected.images)!==JSON.stringify(draft.images));
    const priorCategoryIds = selected && "categoryIds" in selected ? selected.categoryIds??[] : [];
    const categoriesChanged = resource==="styles" && (!selected || JSON.stringify([...priorCategoryIds].sort())!==JSON.stringify([...draft.categoryIds].sort()));
    if(categoriesChanged && (!draft.categoryIds.some(id=>activeCelebrations.some(item=>item.id===id)) || draft.categoryIds.some(id=>!activeCelebrations.some(item=>item.id===id)&&!priorCategoryIds.includes(id)))) {setFormError("Choose at least one active celebration. Inactive categories cannot be newly linked.");return;}
    if(resource==="styles"&&(!draft.description.trim()||(galleryChanged&&(draft.images.length<4||draft.images.length>12||new Set(draft.images.map(image=>image.url)).size!==draft.images.length||draft.images.some(image=>!image.url||!image.title?.trim()||image.title.trim().length>80||!image.caption.trim()||image.caption.trim().length>200))))){setFormError("Add a description and four to twelve distinct gallery images, each with a title (up to 80 characters) and detail (up to 200).");return;}
    setWorking(true);
    try {
      const input=inputFor(resource,draft,!!selected);
      if(resource==="celebrations"&&selected&&"iconKey" in selected&&selected.iconKey===draft.iconKey) delete input.iconKey;
      if(resource==="celebrations"&&selected&&!traditionsChanged) delete input.traditions;
      if(resource==="styles" && selected && !galleryChanged) delete input.images;
      if(resource==="styles" && selected && !categoriesChanged) delete input.categoryIds;
      const row=selected?await updateCatalogue(resource,transport,selected.id,input):await createCatalogue(resource,transport,input);
      merge(row);setFeedback(recordLabel(row)+(selected?" updated.":" created."));setDraft(null);setSelected(null);
    } catch(e){setFormError(errorText(e));} finally{setWorking(false);}
  }
  async function toggle(){
    if(!confirm||working)return;
    setWorking(true);setFormError("");setFeedback("");
    try{
      const row=confirm.active?await deactivateCatalogue(resource,transport,confirm.id):await updateCatalogue(resource,transport,confirm.id,{active:true});
      merge(row);setFeedback(recordLabel(row)+(row.active?" is now active.":" is now hidden from customers."));setConfirm(null);
    }catch(e){setFormError(errorText(e));}finally{setWorking(false);}
  }
  const meta=sections[resource];
  return <div className="catalogue-manager">
    {!embedded&&<PageHeader eyebrow="Marketplace administration" title="Catalogue" description="One source of truth for the customer app. Publish changes without deploying the frontend." actions={<Badge status="neutral">ADMIN ONLY</Badge>}/>}
    <div className="catalogue-tabs" aria-label="Catalogue resource">
      {resources.map(kind=>{const info=sections[kind];const Icon=info.icon;return <Button key={kind} variant="ghost" aria-pressed={resource===kind}
        onClick={()=>{setResource(kind);setQuery("");setFilter("all");setFeedback("");}} className="catalogue-tab">
        <Icon size={20} aria-hidden/><span><strong>{info.title}</strong><small>{info.detail}</small></span><span className="catalogue-count">{records[kind].length}</span>
      </Button>;})}
    </div>
    {feedback&&<Notice>{feedback}</Notice>}{error&&<Notice tone="error">{error}</Notice>}
    <Card className="catalogue-panel">
      <Row className="between catalogue-head"><Stack><Heading>{meta.title}</Heading><Text muted>{activeCount} active · {entries.length-activeCount} inactive · {entries.length} total</Text></Stack>
        <Row className="catalogue-actions"><Button disabled={loading||working} onClick={()=>void refresh()}><RefreshCw size={15} /> Refresh</Button><Button variant="primary" disabled={loading||!!error||working} onClick={()=>start()}><Plus size={16}/> Add {meta.singular}</Button></Row></Row>
      <Row className="catalogue-filters"><div className="catalogue-search"><Search size={16} aria-hidden/><input aria-label={"Search "+meta.title.toLowerCase()} placeholder={"Search "+meta.title.toLowerCase()+"…"} value={query} onChange={event=>setQuery(event.target.value)}/></div>
        <Select label="Filter catalogue status" options={[{value:"all",label:"All statuses"},{value:"active",label:"Active"},{value:"inactive",label:"Inactive"}]} value={filter} onChange={event=>setFilter(event.target.value)}/></Row>
      {loading?<Skeleton/>:!filtered.length?<EmptyState title="No matching entries" description={error?"Reconnect to the backend and refresh.":"Try another search or add an entry."}/>:resource==="styles"?
        <div className="catalogue-style-grid">{filtered.map(row=>{if(!("images" in row))return null;return <article className="catalogue-style-card" key={row.id}>
          <div className="catalogue-card-photos">{row.images.slice(0,4).map(image=>{const src=cataloguePhoto(image.url,transport);return src?<figure key={image.url} className="catalogue-card-photo"><img src={src} alt={image.caption} loading="lazy"/>{image.title&&<figcaption>{image.title}</figcaption>}</figure>:null;})}</div>
          <div className="catalogue-card-body"><Row className="between"><Heading level={3}>{row.name}</Heading><Badge status={row.active?"positive":"neutral"}>{row.active?"Active":"Inactive"}</Badge></Row>
            <Text muted>{row.description}</Text><div className="catalogue-style-associations" aria-label="Associated celebrations">{row.categoryIds?.length?row.categoryIds.map(id=>{const celebration=celebrationById.get(id);return <Badge key={id} status="neutral"><span className="catalogue-celebration-label"><CelebrationIcon iconKey={celebration&&"iconKey" in celebration?celebration.iconKey:undefined} size={13}/>{celebration?recordLabel(celebration):id}{celebration?.active?"":" (inactive)"}</span></Badge>;}):<Text muted>No celebrations assigned</Text>}</div><Text className="catalogue-meta">{row.images.length} images · {row.details.length} highlights</Text>
            <Row className="catalogue-actions"><Button onClick={()=>start(row)} aria-label={"Edit "+row.name}><Pencil size={14}/> Edit</Button><Button variant="ghost" onClick={()=>{setFormError("");setConfirm(row);}} aria-label={(row.active?"Deactivate ":"Reactivate ")+row.name}>{row.active?<Archive size={14}/>:<CircleCheck size={14}/>} {row.active?"Deactivate":"Reactivate"}</Button></Row>
          </div></article>;})}</div>:
      <div className="catalogue-table-wrap"><table className="catalogue-table"><thead><tr><th>{resource==="cities"?"City":"Name"}</th><th>{resource==="cities"?"State":"Group"}</th>{resource==="services"&&<th>Recommendations</th>}{resource==="celebrations"&&<th>Traditions</th>}<th>Status</th><th>Actions</th></tr></thead><tbody>
        {filtered.map(row=><tr key={row.id}><td><strong className="catalogue-celebration-label">{resource==="celebrations"&&<CelebrationIcon iconKey={"iconKey" in row?row.iconKey:undefined}/>} {recordLabel(row)}</strong><small>{row.id}</small></td><td>{"state" in row?row.state:"group" in row?row.group:"—"}</td>{resource==="services"&&<td>{"recommendedFor" in row?row.recommendedFor.length?row.recommendedFor.map(id=>{const item=celebrationById.get(id);return <span className="catalogue-recommendation" key={id}><CelebrationIcon iconKey={item&&"iconKey" in item?item.iconKey:undefined} size={13}/>{item?recordLabel(item):id}</span>;}):"None":"—"}</td>}{resource==="celebrations"&&<td><div className="catalogue-style-associations">{"traditions" in row&&row.traditions?.length?row.traditions.map(item=><Badge key={item.id} status="neutral">{item.name}</Badge>):<Text muted>Universal</Text>}</div></td>}<td><Badge status={row.active?"positive":"neutral"}>{row.active?"Active":"Inactive"}</Badge></td><td><Row className="catalogue-actions"><Button variant="ghost" onClick={()=>start(row)} aria-label={"Edit "+recordLabel(row)}><Pencil size={14}/> Edit</Button><Button variant="ghost" onClick={()=>{setFormError("");setConfirm(row);}} aria-label={(row.active?"Deactivate ":"Reactivate ")+recordLabel(row)}>{row.active?<Archive size={14}/>:<CircleCheck size={14}/>} {row.active?"Deactivate":"Reactivate"}</Button></Row></td></tr>)}
      </tbody></table></div>}
    </Card>
    <Dialog title={(selected?"Edit ":"Add ")+meta.singular} open={!!draft} onClose={close} drawer>
      {draft&&<form className="catalogue-form" onSubmit={e=>{e.preventDefault();void save();}}>
        {selected&&<Text muted>Record ID: {selected.id} (stable)</Text>}
        {resource==="cities"?<><Field label="City" value={draft.city} onChange={e=>change("city",e.target.value)} required/><Field label="State" value={draft.state} onChange={e=>change("state",e.target.value)} required/></>:
          <><Field label="Name" value={draft.name} onChange={e=>change("name",e.target.value)} required/>
          {resource!=="styles"&&<Field label="Group" value={draft.group} onChange={e=>change("group",e.target.value)} required/>}
          {resource==="celebrations"&&<fieldset className="catalogue-options catalogue-icon-picker"><legend>Celebration icon</legend><Text muted>Choose a supported icon used by the customer app. Older records without an icon display a neutral calendar.</Text><Row><CelebrationIcon iconKey={draft.iconKey||(selected&&"iconKey" in selected?selected.iconKey:undefined)} size={24}/><Select label="Celebration icon" value={draft.iconKey} options={[{value:"",label:selected?"Keep existing icon":"Choose an icon"},...celebrationIconOptions]} onChange={e=>change("iconKey",e.target.value)}/></Row></fieldset>}
          {resource==="celebrations"&&<fieldset className="catalogue-options catalogue-celebration-options"><legend>Celebration traditions (optional)</legend><Text muted>Discovery metadata for celebration filters, not the customer's personal religion. Leave empty for universal celebrations.</Text>
            {celebrationTraditions.map(item=><Checkbox key={item.id} label={item.name} checked={draft.traditionIds.includes(item.id)} onChange={e=>change("traditionIds",e.target.checked?[...draft.traditionIds,item.id]:draft.traditionIds.filter(id=>id!==item.id))}/>)}
            {draft.traditionIds.filter(id=>!celebrationTraditions.some(item=>item.id===id)).map(id=><Row key={id} className="catalogue-historical-association"><Badge status="neutral">{id} (unsupported legacy)</Badge><Button variant="ghost" aria-label={"Remove unsupported tradition "+id} onClick={()=>change("traditionIds",draft.traditionIds.filter(value=>value!==id))}>Remove</Button></Row>)}
          </fieldset>}
          {!selected&&(resource==="celebrations"||resource==="styles")&&<Field label="Stable ID (optional)" placeholder="Generated if blank" value={draft.id} onChange={e=>change("id",e.target.value)}/>}
          {resource==="services"&&!selected&&<Field label="Stable service key" value={draft.key} onChange={e=>change("key",e.target.value)} required/>}
          </>}
        {resource==="services"&&<fieldset className="catalogue-options"><legend>Recommended for</legend>{records.celebrations.map(item=><Checkbox key={item.id} label={<span className="catalogue-celebration-label"><CelebrationIcon iconKey={"iconKey" in item?item.iconKey:undefined}/>{recordLabel(item)+(item.active?"":" (inactive)")}</span>} checked={draft.recommendedFor.includes(item.id)} onChange={e=>change("recommendedFor",e.target.checked?[...draft.recommendedFor,item.id]:draft.recommendedFor.filter(id=>id!==item.id))}/>)}</fieldset>}
        {resource==="styles"&&<>
          <fieldset className="catalogue-options catalogue-celebration-options"><legend>Relevant celebrations</legend><Text muted>Select the event types for which customers should see this theme. At least one active celebration is required for new or changed associations.</Text>
            {activeCelebrations.length?activeCelebrations.map(item=><Checkbox key={item.id} label={<span className="catalogue-celebration-label"><CelebrationIcon iconKey={"iconKey" in item?item.iconKey:undefined}/>{recordLabel(item)}</span>} checked={draft.categoryIds.includes(item.id)} onChange={e=>change("categoryIds",e.target.checked?[...draft.categoryIds,item.id]:draft.categoryIds.filter(id=>id!==item.id))}/>):<Text muted>No active celebrations available in the backend.</Text>}
            {draft.categoryIds.filter(id=>!activeCelebrations.some(item=>item.id===id)).map(id=><Row key={id} className="catalogue-historical-association"><Badge status="neutral">{celebrationById.has(id)?recordLabel(celebrationById.get(id)!):id} (inactive)</Badge><Button variant="ghost" aria-label={"Remove inactive association "+id} onClick={()=>change("categoryIds",draft.categoryIds.filter(value=>value!==id))}>Remove</Button></Row>)}
          </fieldset>
          <TextArea label="Description" rows={4} value={draft.description} onChange={e=>change("description",e.target.value)} required/>
          <TextArea label="Style highlights (one per line)" rows={4} value={draft.details} onChange={e=>change("details",e.target.value)}/>
          <Row className="between"><Heading level={3}>Gallery images</Heading><Badge status="neutral">{draft.images.length} images</Badge></Row>
          <Text muted>Choose approved backend photos and set a separate headline and supporting detail for each. The first image is the primary preview. New and changed galleries require four to twelve distinct photos with titles and details. An unchanged older gallery can retain its images. New image upload is not yet available.</Text>
          {draft.images.map((image,index)=><div className="catalogue-image-editor" key={index}>
            <div className="catalogue-image-thumb">{cataloguePhoto(image.url,transport)?<img src={cataloguePhoto(image.url,transport)} alt={image.caption||"Selected gallery image"}/>:<ImagePlus size={24}/>}</div>
            <Stack><Select label={"Photo "+(index+1)} value={image.url} options={[{value:"",label:"Choose gallery photo"},...photos.map(photo=>({value:photo.url,label:photo.title||photo.caption||photo.url.split("/").at(-1)||photo.url}))]} onChange={e=>{const photo=photos.find(row=>row.url===e.target.value);changeImage(index,photo??{url:"",title:"",caption:""});}}/>
              <Field label={"Headline "+(index+1)} value={image.title||""} onChange={e=>changeImage(index,{title:e.target.value})} placeholder="Photo headline" maxLength={80}/>
              <Field label={"Detail "+(index+1)} value={image.caption} onChange={e=>changeImage(index,{caption:e.target.value})} placeholder="Supporting photo detail" maxLength={200} required/></Stack>
            <Button variant="ghost" aria-label={"Remove gallery image "+(index+1)} onClick={()=>change("images",draft.images.filter((_,i)=>i!==index))}><Trash2 size={16}/></Button></div>)}
          <Button disabled={draft.images.length>=12} onClick={()=>change("images",[...draft.images,{url:"",title:"",caption:""}])}><ImagePlus size={16}/> Add image</Button>
        </>}
        {!selected&&(resource==="celebrations"||resource==="services")?<Notice>New planner entries are saved as inactive until matching planner support is available.</Notice>:<Checkbox label="Active (visible to customers)" checked={draft.active} onChange={e=>change("active",e.target.checked)}/>}
        {formError&&<Notice tone="error">{formError}</Notice>}
        <Row className="catalogue-form-actions"><Button disabled={working} onClick={close}>Cancel</Button><Button type="submit" variant="primary" disabled={working}>{working?"Saving…":"Save "+meta.singular}<ArrowUpRight size={15}/></Button></Row>
      </form>}
    </Dialog>
    <Dialog title={confirm?.active?"Deactivate entry":"Reactivate entry"} open={!!confirm} onClose={()=>{if(!working)setConfirm(null);}}>
      {confirm&&<Stack><Text><strong>{recordLabel(confirm)}</strong> will {confirm.active?"be hidden from customers. Its ID and existing references remain intact.":"be shown to customers again if it is eligible for publication."}</Text>{formError&&<Notice tone="error">{formError}</Notice>}<Row className="catalogue-form-actions"><Button disabled={working} onClick={()=>setConfirm(null)}>Cancel</Button><Button disabled={working} variant="primary" onClick={()=>void toggle()}>{working?"Saving…":confirm.active?"Confirm deactivation":"Confirm reactivation"}</Button></Row></Stack>}
    </Dialog>
  </div>;
}
