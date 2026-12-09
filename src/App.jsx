import { useMemo, useState } from "react";
import {
  LayoutDashboard, School, Users, Building2, ClipboardList, UserCog,
  FileCheck2, BarChart3, Settings, Menu, Bell, ChevronDown,
  GraduationCap, CalendarDays, ShieldCheck, Plus, Search, Download,
  Printer, Upload, Send, CheckCircle2, MapPin, FileSpreadsheet
} from "lucide-react";

const navigation = [
  { label: "Tableau de bord", icon: LayoutDashboard },
  { label: "Provinces & pools", icon: MapPin },
  { label: "Établissements", icon: School },
  { label: "Centres d'examen", icon: Building2 },
  { label: "Listes nominales", icon: Users },
  { label: "Affectations", icon: ClipboardList },
  { label: "Personnel", icon: UserCog },
  { label: "Publication & palmarès", icon: FileCheck2 },
  { label: "Statistiques", icon: BarChart3 }
];

const initialCentres = [
  { province: "Province à définir", codeProvince: "15", pool: "08", nom: "Centre de démonstration", code: "41", implantation: "À compléter", hote: "École hôte à définir", location: "—" }
];

function App() {
  const [active, setActive] = useState("Tableau de bord");
  const [menuOpen, setMenuOpen] = useState(false);
  const [centres, setCentres] = useState(initialCentres);
  const [centreForm, setCentreForm] = useState({ province: "", codeProvince: "", pool: "", nom: "", code: "", implantation: "", hote: "", location: "" });
  const [showCentreForm, setShowCentreForm] = useState(false);
  const [candidate, setCandidate] = useState({ matricule: "", nom: "", postnom: "", prenom: "", sexe: "F", age: "", lieu: "", date: "", choix1: "", choix2: "", choix3: "" });
  const [candidates, setCandidates] = useState([]);
  const [etablissements, setEtablissements] = useState([]);
  const [publication, setPublication] = useState({ recherche:"", matricule:"", nom:"", postnom:"", prenom:"", sexe:"", age:"", lieu:"", date:"", pourcentage:"", choix1:"", choix2:"", choix3:"" });
  const [palmares, setPalmares] = useState([]);
  const [affectationCode, setAffectationCode] = useState("");
  const [affectations, setAffectations] = useState([]);
  const [etabForm, setEtabForm] = useState({ nom:"", matricule:"", regime:"", codeRegime:"", commune:"", centre:"", chef:"", email:"", identifiant:"", motDePasse:"" });
  const [notice, setNotice] = useState("Bienvenue sur TENASOSP MANAGEMENT. Les modules de gestion sont en cours de mise en place.");

  const nav = (label) => { setActive(label); setMenuOpen(false); };
  const addCentre = (e) => {
    e.preventDefault();
    setCentres([...centres, centreForm]);
    setCentreForm({ province: "", codeProvince: "", pool: "", nom: "", code: "", implantation: "", hote: "", location: "" });
    setShowCentreForm(false);
    setNotice("Centre ajouté à cette démonstration. La sauvegarde permanente sera activée avec la base de données.");
  };
  const addCandidate = (e) => {
    e.preventDefault();
    const n = String(candidates.length + 1).padStart(3, "0");
    const code = candidate.matricule || "À générer après validation du format";
    setCandidates([...candidates, { ...candidate, ordre: n, matricule: code, choix1:"", choix2:"", choix3:"" }]);
    setCandidate({ matricule: "", nom: "", postnom: "", prenom: "", sexe: "F", age: "", lieu: "", date: "", choix1: "", choix2: "", choix3: "" });
    setNotice("Candidat ajouté à la démonstration. La génération définitive du matricule sera verrouillée après validation de sa composition.");
  };
  const sortedCandidates = useMemo(() => [...candidates].sort((a,b) => [a.nom,a.postnom,a.prenom].join(" ").localeCompare([b.nom,b.postnom,b.prenom].join(" "), "fr")), [candidates]);

  return (
    <div className="app-shell">
      <aside className={menuOpen ? "sidebar open" : "sidebar"}>
        <div className="brand"><div className="brand-mark"><GraduationCap size={25} /></div><div><strong>TENASOSP</strong><span>MANAGEMENT</span></div></div>
        <div className="side-caption">MENU PRINCIPAL</div>
        <nav>{navigation.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => nav(label)}><Icon size={19}/><span>{label}</span></button>)}</nav>
        <div className="sidebar-bottom"><button className="nav-item" onClick={() => nav("Paramètres")}><Settings size={19}/><span>Paramètres</span></button><div className="secure-note"><ShieldCheck size={17}/><span>Accès sécurisé<br/>Gestion par rôles</span></div></div>
      </aside>
      <main className="main-area">
        <header className="topbar"><button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}><Menu/></button><div className="breadcrumb">TENASOSP <span>/</span> {active}</div><div className="top-actions"><button className="icon-button" aria-label="Notifications"><Bell size={19}/><i/></button><div className="profile"><div className="avatar">AD</div><div className="profile-text"><b>Administrateur</b><span>Pool pédagogique</span></div><ChevronDown size={16}/></div></div></header>
        <section className="content">
          <div className="welcome-row"><div><p className="eyebrow">ESPACE D'ADMINISTRATION</p><h1>{active}</h1><p className="subtitle">Plateforme intégrée de gestion de l'examen national TENASOSP.</p></div><div className="session-chip"><CalendarDays size={16}/> Session d'examen <b>2026–2027</b></div></div>
          <div className="notice"><ShieldCheck size={20}/><div><b>État du projet</b><span>{notice}</span></div></div>
          {active === "Tableau de bord" && <Dashboard centres={centres.length} candidates={candidates.length} onNav={nav}/>}
          {active === "Centres d'examen" && <section className="panel module-panel"><div className="panel-title"><div><h3>Centres d'examen</h3><p>Province, pool, code du centre, implantation, école hôte et localisation.</p></div><button className="primary-button" onClick={() => setShowCentreForm(!showCentreForm)}><Plus size={16}/> Nouveau centre</button></div>
            {showCentreForm && <form className="form-grid" onSubmit={addCentre}>{[["province","Province"],["codeProvince","Code province"],["pool","Code pool"],["nom","Nom du centre"],["code","Code centre"],["implantation","Implantation"],["hote","École hôte"],["location","Location"]].map(([key,label])=><label key={key}>{label}<input required value={centreForm[key]} onChange={e=>setCentreForm({...centreForm,[key]:e.target.value})}/></label>)}<button className="primary-button" type="submit">Enregistrer le centre</button></form>}
            <DataTable headers={["Province / code","Pool","Nom du centre","Code","Implantation","École hôte","Location"]} rows={centres.map(c=>[c.province+" / "+c.codeProvince,c.pool,c.nom,c.code,c.implantation,c.hote,c.location])}/>
          </section>}
          {active === "Listes nominales" && <section className="panel module-panel"><div className="panel-title"><div><h3>Liste nominale des candidats</h3><p>Inscription, classement alphabétique et transmission à l'administrateur.</p></div><div className="button-row"><button className="secondary-button"><Upload size={16}/> Importer Excel</button><button className="secondary-button"><Download size={16}/> Exporter Excel</button><button className="secondary-button" onClick={()=>window.print()}><Printer size={16}/> Imprimer</button></div></div>
            <form className="form-grid" onSubmit={addCandidate}>{[["nom","Nom"],["postnom","Post-nom"],["prenom","Prénom"],["age","Âge"],["lieu","Lieu de naissance"],["date","Date de naissance"]].map(([key,label])=><label key={key}>{label}<input required type={key==="date"?"date":"text"} value={candidate[key]} onChange={e=>setCandidate({...candidate,[key]:e.target.value})}/></label>)}<label>Sexe<select value={candidate.sexe} onChange={e=>setCandidate({...candidate,sexe:e.target.value})}><option>F</option><option>G</option></select></label><label>Matricule<input value={candidate.matricule} placeholder="Attribué automatiquement après validation" onChange={e=>setCandidate({...candidate,matricule:e.target.value})}/></label><button className="primary-button" type="submit"><Plus size={16}/> Ajouter à la liste</button></form>
            <div className="table-tools"><span>{sortedCandidates.length} candidat(s) dans cette démonstration</span><button className="secondary-button"><Send size={15}/> Envoyer à l'administrateur</button></div>
            <DataTable headers={["Nº","Matricule","Nom","Post-nom","Prénom","Sexe","Âge","Lieu naissance","Date naissance"]} rows={sortedCandidates.map((c,i)=>[i+1,c.matricule,c.nom,c.postnom,c.prenom,c.sexe,c.age,c.lieu,c.date])}/>
          </section>}
          {active === "Établissements" && <section className="panel module-panel"><div className="panel-title"><div><h3>Gestion des établissements</h3><p>L'administrateur crée les établissements, les rattache à un centre existant et crée le compte du chef d'établissement.</p></div></div>
            <form className="form-grid" onSubmit={e=>{e.preventDefault();setEtablissements([...etablissements,{...etabForm}]);setEtabForm({nom:"",matricule:"",regime:"",codeRegime:"",commune:"",centre:"",chef:"",email:"",identifiant:"",motDePasse:""});setNotice("Établissement et compte du chef ajoutés à cette démonstration. La création réelle des comptes sera activée avec Supabase.");}}>
              <label>Nom de l'établissement<input required value={etabForm.nom} onChange={e=>setEtabForm({...etabForm,nom:e.target.value})}/></label>
              <label>Matricule de l'établissement<input required value={etabForm.matricule} onChange={e=>setEtabForm({...etabForm,matricule:e.target.value})} placeholder="Matricule officiel"/></label>
              <label>Régime de gestion (R.G)<input required value={etabForm.regime} onChange={e=>setEtabForm({...etabForm,regime:e.target.value})} placeholder="Régime de gestion"/></label>
              <label>Code du régime de gestion<input required value={etabForm.codeRegime} onChange={e=>setEtabForm({...etabForm,codeRegime:e.target.value})}/></label>
              <label>Commune<input required value={etabForm.commune} onChange={e=>setEtabForm({...etabForm,commune:e.target.value})}/></label>
              <label>Centre d'examen<select required value={etabForm.centre} onChange={e=>setEtabForm({...etabForm,centre:e.target.value})}><option value="">Choisir un centre déjà créé</option>{centres.map((c,i)=><option key={i} value={c.nom}>{c.nom} — {c.code}</option>)}</select></label>
              <div className="form-section-label">Compte du chef d'établissement — créé par l'administrateur</div>
              <label>Nom du chef d'établissement<input required value={etabForm.chef} onChange={e=>setEtabForm({...etabForm,chef:e.target.value})}/></label>
              <label>E-mail du chef<input required type="email" value={etabForm.email} onChange={e=>setEtabForm({...etabForm,email:e.target.value})}/></label>
              <label>Identifiant de connexion<input required value={etabForm.identifiant} onChange={e=>setEtabForm({...etabForm,identifiant:e.target.value})}/></label>
              <label>Mot de passe provisoire<input required type="password" minLength="6" value={etabForm.motDePasse} onChange={e=>setEtabForm({...etabForm,motDePasse:e.target.value})}/></label>
              <button className="primary-button" type="submit"><Plus size={16}/> Créer l'établissement et son compte</button>
            </form>
            <div className="table-tools"><b>{etablissements.length} établissement(s) ajouté(s)</b></div>
            <DataTable headers={["Établissement","Matricule établissement","R.G","Code R.G","Commune","Centre","Chef d'établissement","Identifiant"]} rows={etablissements.map(x=>[x.nom,x.matricule,x.regime,x.codeRegime,x.commune,x.centre,x.chef,x.identifiant])}/>
          </section>}
          {active === "Provinces & pools" && <Placeholder title="Référentiel géographique" description="Configurer les provinces et les pools, avec leurs codes officiels utilisés dans la matriculation." fields={["Province","Code province","Pool","Code pool"]}/>}
          {active === "Affectations" && <section className="panel module-panel"><div className="panel-title"><div><h3>Affectation des membres par centre</h3><p>Saisissez le code du centre : ses informations s'affichent automatiquement.</p></div></div>
            <form className="form-grid" onSubmit={e=>{e.preventDefault();const c=centres.find(x=>x.code.trim().toLowerCase()===affectationCode.trim().toLowerCase());if(c){setAffectations([...affectations,{code:c.code,centre:c.nom,province:c.province,implantation:c.implantation,agent:"À compléter",fonction:"À compléter"}]);setNotice("Centre reconnu. Affectation de démonstration ajoutée.");}}}>
              <label>Code centre<input required value={affectationCode} onChange={e=>setAffectationCode(e.target.value)}/></label>
              {centres.find(x=>x.code.trim().toLowerCase()===affectationCode.trim().toLowerCase()) ? <div className="empty-state"><b>Centre trouvé</b><span>Nom : {centres.find(x=>x.code.trim().toLowerCase()===affectationCode.trim().toLowerCase()).nom} · Province : {centres.find(x=>x.code.trim().toLowerCase()===affectationCode.trim().toLowerCase()).province} · Implantation : {centres.find(x=>x.code.trim().toLowerCase()===affectationCode.trim().toLowerCase()).implantation}</span></div> : <p className="subtitle">Les informations du centre apparaîtront après saisie d'un code existant.</p>}
              <button className="primary-button" type="submit" disabled={!centres.some(x=>x.code.trim().toLowerCase()===affectationCode.trim().toLowerCase())}>Charger le centre pour affectation</button>
            </form>
            <DataTable headers={["Code centre","Nom du centre","Province","Implantation","Agent","Fonction"]} rows={affectations.map(a=>[a.code,a.centre,a.province,a.implantation,a.agent,a.fonction])}/>
          </section>}
          {active === "Personnel" && <Placeholder title="Gestion du personnel" description="Enregistrer les membres du personnel et leurs fonctions pour préparer les affectations." fields={["Nom","Post-nom","Prénom","Sexe","Province","Fonction"]}/>}
          {active === "Publication & palmarès" && <section className="panel module-panel"><div className="panel-title"><div><h3>Publication & palmarès</h3><p>Commencez à saisir le nom : les données du candidat sont reprises de la liste nominale.</p></div></div>
            <form className="form-grid" onSubmit={e=>{e.preventDefault();setPalmares([...palmares,{...publication}]);setPublication({recherche:"",matricule:"",nom:"",postnom:"",prenom:"",sexe:"",age:"",lieu:"",date:"",pourcentage:"",choix1:"",choix2:"",choix3:""});setNotice("Résultat ajouté au palmarès de démonstration. Le matricule d'origine est conservé.");}}>
              <label>Rechercher le candidat par nom<input list="candidats-nom" required value={publication.recherche} onChange={e=>{const v=e.target.value;const c=candidates.find(x=>(x.nom+" "+x.postnom+" "+x.prenom).toLowerCase()===v.toLowerCase() || x.nom.toLowerCase()===v.toLowerCase());setPublication(p=>({...p,recherche:v,...(c?{matricule:c.matricule,nom:c.nom,postnom:c.postnom,prenom:c.prenom,sexe:c.sexe,age:c.age,lieu:c.lieu,date:c.date}:{matricule:"",nom:"",postnom:"",prenom:"",sexe:"",age:"",lieu:"",date:""})}));}}/><datalist id="candidats-nom">{candidates.map((c,i)=><option key={i} value={[c.nom,c.postnom,c.prenom].filter(Boolean).join(" ")}/>)}</datalist></label>
              <label>Matricule<input readOnly value={publication.matricule}/></label><label>Nom<input readOnly value={publication.nom}/></label><label>Post-nom<input readOnly value={publication.postnom}/></label><label>Prénom<input readOnly value={publication.prenom}/></label><label>Sexe<input readOnly value={publication.sexe}/></label><label>Âge<input readOnly value={publication.age}/></label><label>Lieu de naissance<input readOnly value={publication.lieu}/></label><label>Date de naissance<input readOnly value={publication.date}/></label>
              <label>Pourcentage (%)<input required type="number" min="0" max="100" step="0.01" value={publication.pourcentage} onChange={e=>setPublication({...publication,pourcentage:e.target.value})}/></label>
              <label>1er choix<input required value={publication.choix1} onChange={e=>setPublication({...publication,choix1:e.target.value})}/></label><label>2e choix<input required value={publication.choix2} onChange={e=>setPublication({...publication,choix2:e.target.value})}/></label><label>3e choix<input required value={publication.choix3} onChange={e=>setPublication({...publication,choix3:e.target.value})}/></label>
              <button className="primary-button" type="submit" disabled={!publication.matricule}>Enregistrer le résultat</button>
            </form>
            <DataTable headers={["Matricule","Nom complet","Sexe","%","Lieu de naissance","Date de naissance","1er choix","2e choix","3e choix"]} rows={palmares.map(p=>[p.matricule,[p.nom,p.postnom,p.prenom].join(" "),p.sexe,p.pourcentage,p.lieu,p.date,p.choix1,p.choix2,p.choix3])}/>
          </section>}
          {active === "Statistiques" && <Placeholder title="Statistiques automatiques par établissement" description="Calculer inscrits, participants, réussites avant/après délibération, échecs et absents, séparément pour les garçons et les filles." fields={["RG","Établissement","Inscrits G/F","Participants G/F","Réussis avant délibération G/F","Réussis après délibération G/F","Échecs G/F","Absents G/F"]}/>}
          {active === "Paramètres" && <Placeholder title="Paramètres" description="Configuration de la session, des règles de matriculation, des rôles et des modèles de documents." fields={["Session d'examen","Règle de matriculation","Règles de validation"]}/>}
          <footer>© 2026 TENASOSP MANAGEMENT <span>Plateforme de gestion des examens</span></footer>
        </section>
      </main>
    </div>
  );
}

function Dashboard({centres,candidates,onNav}) {
  return <><div className="section-heading"><div><h2>Vue d'ensemble</h2><p>Suivi des modules de gestion de la session.</p></div><span className="session-chip">Prototype fonctionnel de l'interface</span></div>
    <div className="stats-grid"><Stat icon={School} label="Établissements" value="—" detail="À enregistrer"/><Stat icon={Users} label="Candidats saisis" value={candidates} detail="Données de démonstration"/><Stat icon={Building2} label="Centres d'examen" value={centres} detail="Centres configurés localement"/><Stat icon={UserCog} label="Agents affectés" value="—" detail="À affecter"/></div>
    <div className="panel module-panel"><div className="panel-title"><div><h3>Modules TENASOSP</h3><p>Accédez aux espaces de gestion.</p></div></div><div className="quick-grid">{navigation.slice(1).map(({label,icon:Icon})=><button className="quick-item" key={label} onClick={()=>onNav(label)}><div className="quick-icon"><Icon size={20}/></div><div><b>{label}</b><span>Ouvrir le module</span></div><span className="quick-arrow">›</span></button>)}</div></div>
  </>;
}
function Placeholder({title,description,fields}) {
  return <section className="panel module-panel"><div className="panel-title"><div><h3>{title}</h3><p>{description}</p></div></div><div className="form-grid">{fields.map(f=><label key={f}>{f}<input placeholder="À configurer"/></label>)}</div><div className="empty-state"><div className="empty-icon"><FileSpreadsheet size={22}/></div><b>Module à connecter à la base de données</b><span>La structure de cet écran est préparée. Les enregistrements, droits d'accès et calculs seront activés lors de l'intégration Supabase.</span></div></section>;
}
function DataTable({headers,rows}) {
  return <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v || "—"}</td>)}</tr>) : <tr><td colSpan={headers.length} className="table-empty">Aucune donnée enregistrée pour le moment.</td></tr>}</tbody></table></div>;
}
function Stat({icon:Icon,label,value,detail}) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={20}/></div></div><strong>{value}</strong><small>{detail}</small></div>; }
export default App;
