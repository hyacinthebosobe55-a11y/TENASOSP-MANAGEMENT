import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";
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
  { label: "Création des comptes", icon: UserCog },
  { label: "Centres d'examen", icon: Building2 },
  { label: "Listes nominales", icon: Users },
  { label: "Palmarès de l'année", icon: FileCheck2 },
  { label: "Palmarès reçu", icon: FileCheck2 },
  { label: "Affectations", icon: ClipboardList },
  { label: "Publication & palmarès", icon: FileCheck2 },
  { label: "Statistiques", icon: BarChart3 }
];

const initialCentres = [];

async function buildSessionUser(user) {
  if (!user?.id) throw new Error("Session utilisateur introuvable.");
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, nom_complet, role, actif, etablissement_id")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!profile || !profile.actif) throw new Error("Aucun profil actif n'est associé à ce compte.");
  let establishment = "";
  if (profile.etablissement_id) {
    const { data: etab, error: etabError } = await supabase
      .from("etablissements")
      .select("nom")
      .eq("id", profile.etablissement_id)
      .maybeSingle();
    if (etabError) throw etabError;
    establishment = etab?.nom || "";
  }
  return {
    id: profile.id,
    email: user.email || "",
    role: profile.role,
    name: profile.nom_complet,
    establishment
  };
}

function App() {
  const [sessionUser, setSessionUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [active, setActive] = useState("Tableau de bord");
  const [menuOpen, setMenuOpen] = useState(false);
  const [provinces, setProvinces] = useState([]);
  const [pools, setPools] = useState([]);
  const [provinceForm, setProvinceForm] = useState({ nom: "", code: "" });
  const [poolForm, setPoolForm] = useState({ provinceId: "", nom: "", code: "" });
  const [geoSaving, setGeoSaving] = useState(false);
  const [centres, setCentres] = useState(initialCentres);
  const [centreForm, setCentreForm] = useState({ province: "", codeProvince: "", pool: "", nom: "", code: "", implantation: "", commune: "", hote: "", location: "" });
  const [showCentreForm, setShowCentreForm] = useState(false);
  const [selectedCentreDetail, setSelectedCentreDetail] = useState("");
  const [candidate, setCandidate] = useState({ matricule: "", nom: "", postnom: "", prenom: "", sexe: "F", age: "", lieu: "", date: "", choix1: "", choix2: "", choix3: "" });
  const [candidates, setCandidates] = useState([]);
  const [selectedReceptionCentre, setSelectedReceptionCentre] = useState("");
  const [selectedReceptionEtablissement, setSelectedReceptionEtablissement] = useState("");
  const [etablissements, setEtablissements] = useState([]);
  const [publication, setPublication] = useState({ recherche:"", matricule:"", nom:"", postnom:"", prenom:"", sexe:"", age:"", lieu:"", date:"", pourcentage:"", choix1:"", choix2:"", choix3:"" });
  const [palmares, setPalmares] = useState([]);
  const [publicationDrafts, setPublicationDrafts] = useState([]);
  const [publicationCentre, setPublicationCentre] = useState("");
  const [palmaresAnneeCentre, setPalmaresAnneeCentre] = useState("");
  const [publicationEtablissement, setPublicationEtablissement] = useState("");
  const [affectationCode, setAffectationCode] = useState("");
  const [affectations, setAffectations] = useState([]);
  const [statistiques, setStatistiques] = useState({});
  const [statCentre, setStatCentre] = useState("");
  const [statEtablissement, setStatEtablissement] = useState("");
  const [affectationForm, setAffectationForm] = useState({ centre:"", fonction:"Surveillant", nom:"", sexe:"M", provenance:"POOL SECONDAIRE" });
  const [etabForm, setEtabForm] = useState({ option:"CTEB", ordre:"", codeEtablissement:"", nom:"", matricule:"", regime:"", codeRegime:"", commune:"", centre:"", chef:"", emailChef:"", observations:"" });
  const [compteChefForm, setCompteChefForm] = useState({ etablissement:"", chef:"", email:"", identifiant:"", motDePasse:"" });
  const [comptesChefs, setComptesChefs] = useState([]);
  const [notice, setNotice] = useState("Bienvenue sur TENASOSP MANAGEMENT. Les modules de gestion sont en cours de mise en place.");

  const nav = (label) => { setActive(label); setMenuOpen(false); };

  useEffect(() => {
    if (!sessionUser || sessionUser.role !== "admin") return;
    let cancelled = false;
    const loadGeography = async () => {
      const [provinceResult, poolResult, centreResult, etabResult] = await Promise.all([
        supabase.from("provinces").select("id, nom, code").order("nom"),
        supabase.from("pools").select("id, province_id, nom, code").order("nom"),
        supabase.from("centres").select("id, pool_id, nom, code, implantation, commune, ecole_hote").order("nom"),
        supabase.from("etablissements").select("id, centre_id, option, numero_ordre, code_etablissement, nom, matricule, regime_gestion, code_regime, commune, nom_chef, email_chef, observations").order("nom")
      ]);
      if (cancelled) return;
      const failure = provinceResult.error || poolResult.error || centreResult.error || etabResult.error;
      if (failure) {
        setNotice("Erreur de chargement des données : " + failure.message);
        return;
      }
      const provinceRows = provinceResult.data || [];
      const poolRows = poolResult.data || [];
      const centreRows = centreResult.data || [];
      const etabRows = etabResult.data || [];
      setProvinces(provinceRows);
      setPools(poolRows);
      setCentres(centreRows.map(c => {
        const pool = poolRows.find(p => p.id === c.pool_id) || {};
        const province = provinceRows.find(p => p.id === pool.province_id) || {};
        return { id:c.id, pool_id:c.pool_id, province:province.nom || "", codeProvince:province.code || "", pool:pool.nom || "", poolCode:pool.code || "", nom:c.nom, code:c.code, implantation:c.implantation || "", commune:c.commune || "", hote:c.ecole_hote || "", location:"" };
      }));
      setEtablissements(etabRows.map(e => {
        const centre = centreRows.find(c => c.id === e.centre_id) || {};
        return { id:e.id, centre_id:e.centre_id, centre:centre.nom || "", option:e.option || "", ordre:e.numero_ordre || "", codeEtablissement:e.code_etablissement || "", nom:e.nom || "", matricule:e.matricule || "", regime:e.regime_gestion || "", codeRegime:e.code_regime || "", commune:e.commune || "", chef:e.nom_chef || "", emailChef:e.email_chef || "", observations:e.observations || "" };
      }));
    };
    loadGeography();
    return () => { cancelled = true; };
  }, [sessionUser]);

  const addProvince = async (e) => {
    e.preventDefault();
    setGeoSaving(true);
    const payload = { nom: provinceForm.nom.trim(), code: provinceForm.code.trim() };
    const { data, error } = await supabase.from("provinces").insert(payload).select("id, nom, code").single();
    setGeoSaving(false);
    if (error) { setNotice("Impossible d'enregistrer la province : " + error.message); return; }
    setProvinces(current => [...current, data].sort((a,b)=>a.nom.localeCompare(b.nom,"fr")));
    setProvinceForm({ nom: "", code: "" });
    setNotice("Province enregistrée dans Supabase.");
  };

  const addPool = async (e) => {
    e.preventDefault();
    if (!poolForm.provinceId) { setNotice("Sélectionnez d'abord une province."); return; }
    setGeoSaving(true);
    const payload = { province_id: poolForm.provinceId, nom: poolForm.nom.trim(), code: poolForm.code.trim() };
    const { data, error } = await supabase.from("pools").insert(payload).select("id, province_id, nom, code").single();
    setGeoSaving(false);
    if (error) { setNotice("Impossible d'enregistrer le pool : " + error.message); return; }
    setPools(current => [...current, data].sort((a,b)=>a.nom.localeCompare(b.nom,"fr")));
    setPoolForm({ provinceId: "", nom: "", code: "" });
    setNotice("Pool enregistré et rattaché à sa province dans Supabase.");
  };

  const addCentre = async (e) => {
    e.preventDefault();
    const selectedPool = pools.find(p => p.id === centreForm.pool);
    if (!selectedPool) { setNotice("Sélectionnez un pool déjà enregistré."); return; }
    const payload = { pool_id:selectedPool.id, nom:centreForm.nom.trim(), code:centreForm.code.trim(), implantation:centreForm.implantation.trim(), commune:centreForm.commune.trim(), ecole_hote:centreForm.hote.trim() };
    const { data, error } = await supabase.from("centres").insert(payload).select("id, pool_id, nom, code, implantation, commune, ecole_hote").single();
    if (error) { setNotice("Impossible d'enregistrer le centre : " + error.message); return; }
    const province = provinces.find(p => p.id === selectedPool.province_id) || {};
    setCentres(current => [...current, { id:data.id, pool_id:data.pool_id, province:province.nom || "", codeProvince:province.code || "", pool:selectedPool.nom, poolCode:selectedPool.code, nom:data.nom, code:data.code, implantation:data.implantation, commune:data.commune, hote:data.ecole_hote, location:"" }]);
    setCentreForm({ province: "", codeProvince: "", pool: "", nom: "", code: "", implantation: "", commune: "", hote: "", location: "" });
    setShowCentreForm(false);
    setNotice("Centre enregistré durablement dans Supabase.");
  };
  const addCandidate = (e) => {
    e.preventDefault();
    const n = String(candidates.length + 1).padStart(3, "0");
    const code = candidate.matricule || "À générer après validation du format";
    const nomEtablissement = sessionUser?.establishment || "Établissement non défini";
    const centreEtablissement = etablissements.find(x => x.nom === nomEtablissement)?.centre || centres[0]?.nom || "Centre non affecté";
    setCandidates([...candidates, { ...candidate, ordre: n, matricule: code, choix1:"", choix2:"", choix3:"", etablissement: nomEtablissement, centre: centreEtablissement, soumisPar: sessionUser?.name || "", statut:"Reçue" }]);
    setCandidate({ matricule: "", nom: "", postnom: "", prenom: "", sexe: "F", age: "", lieu: "", date: "", choix1: "", choix2: "", choix3: "" });
    setNotice("Liste nominale transmise à l’administrateur avec le nom de votre établissement.");
  };
  const sortedCandidates = useMemo(() => [...candidates].sort((a,b) => [a.nom,a.postnom,a.prenom].join(" ").localeCompare([b.nom,b.postnom,b.prenom].join(" "), "fr")), [candidates]);
  useEffect(() => {
    let mounted = true;
    const restoreSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        try {
          const profile = await buildSessionUser(data.session.user);
          if (mounted) {
            setSessionUser(profile);
            setActive(profile.role === "admin" ? "Tableau de bord" : "Listes nominales");
          }
        } catch (error) {
          await supabase.auth.signOut();
          if (mounted) setLoginError(error.message || "Profil utilisateur invalide.");
        }
      }
      if (mounted) setAuthChecking(false);
    };
    restoreSession();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user && mounted) setSessionUser(null);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const login = async (e) => {
    e.preventDefault();
    setLoginError("");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword
    });
    if (error) {
      setLoginError("Erreur Supabase : " + error.message);
      return;
    }
    try {
      const profile = await buildSessionUser(data.user);
      setSessionUser(profile);
      setActive(profile.role === "admin" ? "Tableau de bord" : "Listes nominales");
      setNotice(profile.role === "admin" ? "Connecté à l’espace administrateur." : "Connecté à l’espace de " + profile.establishment + ".");
    } catch (profileError) {
      await supabase.auth.signOut();
      setLoginError(profileError.message || "Votre profil n'est pas configuré.");
    }
  };
  const logout = async () => {
    await supabase.auth.signOut();
    setSessionUser(null);
    setLoginEmail("");
    setLoginPassword("");
    setActive("Tableau de bord");
    setNotice("Vous êtes déconnecté.");
  };
  const printCentreEtablissements = (centreNom) => {
    const centre = centres.find(x => x.nom === centreNom) || {};
    const rows = etablissements.filter(e => e.centre === centreNom).sort((a,b) => (Number(a.ordre)||9999)-(Number(b.ordre)||9999) || a.nom.localeCompare(b.nom,"fr"));
    if (!rows.length) { setNotice("Aucun établissement n'est encore rattaché à ce centre."); return; }
    const esc = v => String(v ?? "").replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const stats = rows.map((e,i) => { const cs=candidates.filter(k=>k.etablissement===e.nom); return {i:i+1,e,eff:cs.length,f:cs.filter(k=>(k.sexe||"").toUpperCase()==="F").length,g:cs.filter(k=>["M","G"].includes((k.sexe||"").toUpperCase())).length}; });
    const total=stats.reduce((a,x)=>({eff:a.eff+x.eff,f:a.f+x.f,g:a.g+x.g}),{eff:0,f:0,g:0});
    const body=stats.map(x=>'<tr><td>'+x.i+'</td><td>'+esc(x.e.option)+'</td><td>'+esc(x.e.ordre)+'</td><td>'+esc(x.e.codeEtablissement)+'</td><td>'+esc(x.e.nom)+'</td><td>'+esc(x.e.commune||centre.commune)+'</td><td>'+x.eff+'</td><td>'+x.f+'</td><td>'+x.g+'</td><td>'+esc(x.e.observations)+'</td></tr>').join("");
    const html='<!doctype html><html><head><meta charset="utf-8"><title>LISTE NOMINALE ET CODÉE DES ÉTABLISSEMENTS</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:Arial,sans-serif;color:#111}header{text-align:center;font-weight:bold;line-height:1.5;margin-bottom:18px}.meta{display:flex;justify-content:space-between;margin:8px 0 16px;font-size:12px}h2{text-align:center;font-size:17px;text-decoration:underline;margin:18px 0}table{border-collapse:collapse;width:100%;font-size:10px}th,td{border:1px solid #222;padding:7px 5px}th{text-align:center;background:#eee}td:nth-child(1),td:nth-child(2),td:nth-child(3),td:nth-child(4),td:nth-child(7),td:nth-child(8),td:nth-child(9){text-align:center}.total{font-weight:bold}footer{display:flex;justify-content:space-between;margin-top:35px;font-size:12px}footer div{text-align:center;min-width:220px}</style></head><body><header>RÉPUBLIQUE DÉMOCRATIQUE DU CONGO<br>MINISTÈRE DE L’ÉDUCATION NATIONALE ET NOUVELLE CITOYENNETÉ<br>INSPECTION GÉNÉRALE – TENASOSP</header><h2>LISTE NOMINALE ET CODÉE DES ÉTABLISSEMENTS</h2><div class="meta"><span><b>PROVINCE :</b> '+esc(centre.province)+' &nbsp; <b>CODE :</b> '+esc(centre.codeProvince)+'</span><span><b>CENTRE :</b> '+esc(centreNom)+' &nbsp; <b>CODE :</b> '+esc(centre.code)+'</span></div><div class="meta"><span><b>POOL :</b> '+esc(centre.pool)+'</span><span><b>IMPLANTATION :</b> '+esc(centre.implantation)+'</span><span><b>ÉCOLE HÔTE :</b> '+esc(centre.hote)+'</span></div><table><thead><tr><th>N°</th><th>OPTION</th><th>N° ORD./ORD</th><th>Code établissement</th><th>ÉTABLISSEMENTS</th><th>COMMUNE</th><th>EFFECTIFS</th><th>F</th><th>G</th><th>OBS.</th></tr></thead><tbody>'+body+'<tr class="total"><td colspan="6">TOTAL</td><td>'+total.eff+'</td><td>'+total.f+'</td><td>'+total.g+'</td><td></td></tr></tbody></table><footer><b>Sceau du pool</b><div>Fait à Kinshasa le ……/……/2026<br>Chef de pool<br><br><br>____________________________</div></footer></body></html>';
    const w=window.open("","_blank"); if(!w){setNotice("Autorisez les fenêtres pop-up pour imprimer cette liste.");return;} w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),700);
  };
  const printAllEtablissements = () => {
    if (!etablissements.length) { setNotice("Aucun établissement enregistré à imprimer."); return; }
    const esc = v => String(v ?? "").replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const rows = [...etablissements].sort((a,b)=>(a.centre||"").localeCompare(b.centre||"","fr") || (Number(a.ordre)||9999)-(Number(b.ordre)||9999) || a.nom.localeCompare(b.nom,"fr"));
    const body = rows.map((e,i)=>{const cs=candidates.filter(c=>c.etablissement===e.nom);const filles=cs.filter(c=>(c.sexe||"").toUpperCase()==="F").length;const garcons=cs.filter(c=>["M","G"].includes((c.sexe||"").toUpperCase())).length;return '<tr><td>'+(i+1)+'</td><td>'+esc(e.option)+'</td><td>'+esc(e.ordre)+'</td><td>'+esc(e.codeEtablissement)+'</td><td>'+esc(e.nom)+'</td><td>'+esc(e.matricule)+'</td><td>'+esc(e.regime)+'</td><td>'+esc(e.codeRegime)+'</td><td>'+esc(e.chef)+'</td><td>'+esc(e.emailChef)+'</td><td>'+esc(e.commune)+'</td><td>'+esc(e.centre)+'</td><td>'+cs.length+'</td><td>'+filles+'</td><td>'+garcons+'</td><td>'+esc(e.observations)+'</td></tr>';}).join("");
    const html='<!doctype html><html><head><meta charset="utf-8"><title>Liste complète des établissements</title><style>@page{size:A4 landscape;margin:9mm}body{font-family:Arial,sans-serif;color:#111}header{text-align:center;font-weight:bold;line-height:1.5;margin-bottom:14px}h2{text-align:center;font-size:16px;text-decoration:underline}table{border-collapse:collapse;width:100%;font-size:8px}th,td{border:1px solid #222;padding:5px 3px}th{background:#eee;text-align:center}td:nth-child(1),td:nth-child(3),td:nth-child(13),td:nth-child(14),td:nth-child(15){text-align:center}footer{margin-top:28px;display:flex;justify-content:space-between}</style></head><body><header>RÉPUBLIQUE DÉMOCRATIQUE DU CONGO<br>MINISTÈRE DE L’ÉDUCATION NATIONALE ET NOUVELLE CITOYENNETÉ<br>INSPECTION GÉNÉRALE – TENASOSP</header><h2>LISTE GÉNÉRALE DE TOUS LES ÉTABLISSEMENTS</h2><p><b>Nombre total d\'établissements :</b> '+rows.length+'</p><table><thead><tr><th>N°</th><th>Option</th><th>N° ordre</th><th>Code établissement</th><th>Établissement</th><th>Matricule</th><th>R.G</th><th>Code R.G</th><th>Chef d\'établissement</th><th>E-mail du chef</th><th>Commune</th><th>Centre</th><th>Effectif</th><th>F</th><th>G</th><th>Observations</th></tr></thead><tbody>'+body+'</tbody></table><footer><b>Sceau du pool</b><span>Fait à Kinshasa le ……/……/2026<br>Chef de pool<br><br>________________________</span></footer></body></html>';
    const w=window.open("","_blank");if(!w){setNotice("Autorisez les fenêtres pop-up pour imprimer la liste générale.");return;}w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),700);
  };
  const printComptesChefs = () => {
    if (!comptesChefs.length) { setNotice("Aucun compte de chef créé à imprimer."); return; }
    const esc = v => String(v ?? "").replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const body = comptesChefs.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(x.etablissement)+'</td><td>'+esc(x.chef)+'</td><td>'+esc(x.email)+'</td><td>'+esc(x.identifiant)+'</td></tr>').join("");
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>Liste générale des comptes des chefs</title><style>@page{size:A4 portrait;margin:15mm}body{font-family:Arial,sans-serif;color:#111;font-size:12px}header{text-align:center;font-weight:bold;line-height:1.55;margin-bottom:22px}.sub{text-align:center;margin:5px 0 20px}h2{text-align:center;font-size:16px;text-decoration:underline;margin:18px 0}table{border-collapse:collapse;width:100%;font-size:10px}th,td{border:1px solid #222;padding:8px 6px}th{background:#eee;text-align:center}td:first-child{text-align:center}.signature{display:flex;justify-content:space-between;margin-top:45px}.signature div{text-align:center;min-width:190px}.date{text-align:right;margin-top:25px}</style></head><body><header>RÉPUBLIQUE DÉMOCRATIQUE DU CONGO<br>MINISTÈRE DE L’ÉDUCATION NATIONALE ET NOUVELLE CITOYENNETÉ<br>INSPECTION GÉNÉRALE – TENASOSP</header><div class="sub"><b>SESSION TENASOSP 2026</b></div><h2>LISTE GÉNÉRALE DES COMPTES DES CHEFS D’ÉTABLISSEMENT</h2><p><b>Nombre total de comptes :</b> '+comptesChefs.length+'</p><table><thead><tr><th>N°</th><th>Établissement</th><th>Nom du chef d’établissement</th><th>E-mail</th><th>Identifiant</th></tr></thead><tbody>'+body+'</tbody></table><p class="date">Fait à Kinshasa le ……/……/2026</p><div class="signature"><div><b>Sceau du pool</b></div><div><b>Pour l’administration<br>Le Chef de pool</b><br><br><br>________________________</div></div></body></html>';
    const w=window.open("","_blank");if(!w){setNotice("Autorisez les fenêtres pop-up pour imprimer.");return;}
    w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),700);
  };
  const printFicheCompteChef = (compte) => {
    const esc = v => String(v ?? "").replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>Fiche individuelle du compte chef</title><style>@page{size:A4 portrait;margin:20mm}body{font-family:Arial,sans-serif;color:#111}.header{text-align:center;font-weight:bold;line-height:1.6;margin-bottom:25px}.card{border:1.5px solid #222;padding:25px 30px;margin:15px auto;max-width:650px}h2{text-align:center;font-size:16px;text-decoration:underline;line-height:1.5;margin:20px 0 30px}.session{text-align:center;font-weight:bold;margin-bottom:25px}.row{padding:14px 5px;border-bottom:1px solid #aaa;font-size:13px}b.label{display:inline-block;width:190px}.note{font-size:11px;margin-top:25px;line-height:1.5}.date{text-align:right;margin-top:35px;font-size:12px}.signature{display:flex;justify-content:space-between;margin-top:45px}.signature div{text-align:center;min-width:190px;font-size:12px}</style></head><body><div class="header">RÉPUBLIQUE DÉMOCRATIQUE DU CONGO<br>MINISTÈRE DE L’ÉDUCATION NATIONALE ET NOUVELLE CITOYENNETÉ<br>INSPECTION GÉNÉRALE – TENASOSP</div><div class="card"><div class="session">SESSION TENASOSP 2026</div><h2>FICHE INDIVIDUELLE DE CRÉATION DU COMPTE<br>CHEF D’ÉTABLISSEMENT</h2><div class="row"><b class="label">Établissement :</b>'+esc(compte.etablissement)+'</div><div class="row"><b class="label">Nom du chef :</b>'+esc(compte.chef)+'</div><div class="row"><b class="label">Adresse e-mail :</b>'+esc(compte.email)+'</div><div class="row"><b class="label">Identifiant de connexion :</b>'+esc(compte.identifiant)+'</div><p class="note">Cette fiche confirme la création du compte d’accès à la plateforme TENASOSP MANAGEMENT. Le mot de passe n’est volontairement pas imprimé pour des raisons de sécurité.</p><p class="date">Fait à Kinshasa le ……/……/2026</p><div class="signature"><div><b>Sceau du pool</b></div><div><b>Pour l’administration<br>Le Chef de pool</b><br><br><br>________________________</div></div></div></body></html>';
    const w=window.open("","_blank");if(!w){setNotice("Autorisez les fenêtres pop-up pour imprimer.");return;}
    w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),700);
  };
  const printCentrePalmares = (centreNom = publicationCentre) => {
    const centre = centres.find(x => x.nom === centreNom) || {};
    const rows = palmares.filter(p => p.centre === centreNom);
    if (!rows.length) { setNotice("Aucun résultat publié pour ce centre."); return; }
    const esc = v => String(v ?? "").replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const names = [...new Set(rows.map(p => p.etablissement))].sort((a,b)=>a.localeCompare(b,"fr"));
    const pages = names.map((name, index) => {
      const etab = etablissements.find(e => e.nom === name) || {};
      const list = rows.filter(p => p.etablissement === name).sort((a,b)=>[a.nom,a.postnom,a.prenom].join(" ").localeCompare([b.nom,b.postnom,b.prenom].join(" "),"fr"));
      const body = list.map((p,i)=>'<tr><td>'+String(i+1).padStart(2,"0")+'</td><td>'+esc(p.matricule)+'</td><td>'+esc([p.nom,p.postnom,p.prenom].filter(Boolean).join(" "))+'</td><td>'+esc(p.sexe)+'</td><td>'+esc(p.lieu)+'</td><td>'+esc(p.date)+'</td><td>'+esc(p.pourcentage)+'</td><td>'+esc(p.choix1)+'</td><td>'+esc(p.choix2)+'</td><td>'+esc(p.choix3)+'</td></tr>').join("");
      return '<section class="sheet"><header><div class="republique">République Démocratique du Congo<br><small>Ministère de l’Éducation nationale et nouvelle Citoyenneté</small></div><div class="inspection">INSPECTION GÉNÉRALE<br>TENASOSP<h2>RÉSULTATS TENASOSP</h2></div></header><div class="meta"><div><b>PROVINCE</b> : '+esc(centre.province)+' <span>CODE : '+esc(centre.codeProvince)+'</span></div><div><b>POOL</b> : '+esc(centre.pool)+' <span>CODE : '+esc(centre.pool)+'</span></div><div><b>CENTRE</b> : '+esc(centre.nom)+' <span>CODE : '+esc(centre.code)+'</span></div><div><b>ÉTABLISSEMENT</b> : '+esc(name)+' <span>CODE : '+esc(etab.matricule)+'</span></div><div><b>GESTION</b> : '+esc(etab.regime)+' <span>CODE : '+esc(etab.codeRegime)+'</span></div></div><table><thead><tr><th>N°</th><th>Matricule</th><th>Nom, post-nom et prénom</th><th>Sexe</th><th>Lieu de naissance</th><th>Date de naissance</th><th>%</th><th>1er choix</th><th>2e choix</th><th>3e choix</th></tr></thead><tbody>'+body+'</tbody></table><footer><b>Sceau du pool</b><div>Fait à Kinshasa le ……/……/2026<br>Chef de pool<br><br><br>________________________________</div></footer><small class="page-number">Établissement '+(index+1)+' / '+names.length+'</small></section>';
    }).join("");
    const w = window.open("", "_blank");
    if (!w) { setNotice("Autorisez les fenêtres pop-up pour imprimer le palmarès."); return; }
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Palmarès - '+esc(centreNom)+'</title><style>'+officialPrintCss("landscape")+'</style></head><body>'+pages+'</body></html>');
    w.document.close();
    w.focus();
    setTimeout(()=>w.print(),700);
  };
  const printNominalList = () => {
    const esc = v => String(v ?? "").replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    let source = candidates;
    if (sessionUser.role === "chef") source = candidates.filter(c => c.etablissement === sessionUser.establishment);
    else if (selectedReceptionEtablissement) source = candidates.filter(c => c.etablissement === selectedReceptionEtablissement && (c.centre || "Centre non affecté") === selectedReceptionCentre);
    if (!source.length) { setNotice("Aucun candidat à imprimer pour cette sélection."); return; }
    const groups = sessionUser.role === "chef" ? [{centre: source[0]?.centre || "Centre non affecté", etablissement: sessionUser.establishment, rows: source}] : [...new Set(source.map(c => (c.centre || "Centre non affecté") + "||" + c.etablissement))].sort((a,b)=>a.localeCompare(b,"fr")).map(key => { const [centre, etablissement] = key.split("||"); return {centre, etablissement, rows: source.filter(c => (c.centre || "Centre non affecté") === centre && c.etablissement === etablissement)}; });
    const pages = groups.map((g, index) => {
      const centre = centres.find(x => x.nom === g.centre) || {};
      const etab = etablissements.find(x => x.nom === g.etablissement) || {};
      const rows = [...g.rows].sort((a,b)=>[a.nom,a.postnom,a.prenom].join(" ").localeCompare([b.nom,b.postnom,b.prenom].join(" "),"fr"));
      const body = rows.map((p,i)=>"<tr><td>"+String(i+1).padStart(2,"0")+"</td><td>"+esc(p.matricule)+"</td><td>"+esc(p.nom)+"</td><td>"+esc(p.postnom)+"</td><td>"+esc(p.prenom)+"</td><td>"+esc(p.sexe)+"</td><td>"+esc(p.age)+"</td><td>"+esc(p.lieu)+"</td><td>"+esc(p.date)+"</td></tr>").join("");
      return '<section class="sheet"><header><div class="republique">République Démocratique du<br><small>Ministère de l’Éducation nationale et nouvelle Citoyenneté</small></div><div class="inspection">INSPECTION GÉNÉRALE<br>TENASOSP<h2>LISTE NOMINALE DES CANDIDATS</h2></div></header><div class="meta"><div><b>PROVINCE</b> : '+esc(centre.province)+' <span>CODE : '+esc(centre.codeProvince)+'</span></div><div><b>POOL</b> : '+esc(centre.pool)+' <span>CODE : '+esc(centre.pool)+'</span></div><div><b>CENTRE</b> : '+esc(g.centre)+' <span>CODE : '+esc(centre.code)+'</span></div><div><b>ÉTABLISSEMENT</b> : '+esc(g.etablissement)+' <span>MATRICULE : '+esc(etab.matricule)+'</span></div><div><b>GESTION (R.G)</b> : '+esc(etab.regime)+' <span>CODE : '+esc(etab.codeRegime)+'</span></div></div><table><thead><tr><th>N°</th><th>Matricule</th><th>Nom</th><th>Post-nom</th><th>Prénom</th><th>Sexe</th><th>Âge</th><th>Lieu de naissance</th><th>Date de naissance</th></tr></thead><tbody>'+body+'</tbody></table><footer><b>Sceau du pool</b><div>Fait à Kinshasa le ……/……/2026<br>Chef de pool<br><br><br>________________________________</div></footer><small class="page-number">Établissement '+(index+1)+' / '+groups.length+'</small></section>';
    }).join("");
    const w = window.open("", "_blank");
    if (!w) { setNotice("Autorisez les fenêtres pop-up pour imprimer la liste nominale."); return; }
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Liste nominale TENASOSP</title><style>'+officialPrintCss("portrait")+'</style></head><body>'+pages+'</body></html>');
    w.document.close(); w.focus(); setTimeout(()=>w.print(),700);
  };
  const printPalmaresEtablissement = (rows, title) => {
    if (!rows.length) { setNotice("Aucun résultat publié à imprimer."); return; }
    const centre = centres.find(x => x.nom === (rows[0].centre || publicationCentre)) || {};
    const esc = v => String(v ?? "").replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const etab = etablissements.find(e => e.nom === (rows[0].etablissement || title)) || {};
    const body = [...rows].sort((a,b)=>[a.nom,a.postnom,a.prenom].join(" ").localeCompare([b.nom,b.postnom,b.prenom].join(" "),"fr")).map((p,i)=>"<tr><td>"+String(i+1).padStart(2,"0")+"</td><td>"+esc(p.matricule)+"</td><td>"+esc([p.nom,p.postnom,p.prenom].filter(Boolean).join(" "))+"</td><td>"+esc(p.sexe)+"</td><td>"+esc(p.lieu)+"</td><td>"+esc(p.date)+"</td><td>"+esc(p.pourcentage)+"</td><td>"+esc(p.choix1)+"</td><td>"+esc(p.choix2)+"</td><td>"+esc(p.choix3)+"</td></tr>").join("");
    const page = '<section class="sheet"><header><div class="republique">République Démocratique du<br><small>Ministère de l’Éducation nationale et nouvelle Citoyenneté</small></div><div class="inspection">INSPECTION GÉNÉRALE<br>TENASOSP<h2>RÉSULTATS TENASOSP</h2></div></header><div class="meta"><div><b>PROVINCE</b> : '+esc(centre.province)+' <span>CODE : '+esc(centre.codeProvince)+'</span></div><div><b>POOL</b> : '+esc(centre.pool)+' <span>CODE : '+esc(centre.pool)+'</span></div><div><b>CENTRE</b> : '+esc(rows[0].centre || publicationCentre)+' <span>CODE : '+esc(centre.code)+'</span></div><div><b>ÉTABLISSEMENT</b> : '+esc(rows[0].etablissement || title)+' <span>CODE : '+esc(etab.matricule)+'</span></div><div><b>GESTION</b> : '+esc(etab.regime)+' <span>CODE : '+esc(etab.codeRegime)+'</span></div></div><table><thead><tr><th>N°</th><th>Matricule</th><th>Nom, post-nom et prénom</th><th>Sexe</th><th>Lieu de naissance</th><th>Date de naissance</th><th>%</th><th>1er choix</th><th>2e choix</th><th>3e choix</th></tr></thead><tbody>'+body+'</tbody></table><footer><b>Sceau du pool</b><div>Fait à Kinshasa le ……/……/2026<br>Chef de pool<br><br><br>________________________________</div></footer></section>';
    const w = window.open("", "_blank"); if (!w) { setNotice("Autorisez les fenêtres pop-up pour imprimer le palmarès."); return; }
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Palmarès TENASOSP</title><style>'+officialPrintCss("landscape")+'</style></head><body>'+page+'</body></html>'); w.document.close(); w.focus(); setTimeout(()=>w.print(),700);
  };
  const officialPrintCss = (orientation) => "@page{size:A4 "+orientation+";margin:10mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#111;margin:0}.sheet{page-break-after:always;break-after:page;min-height:185mm;position:relative}header{display:flex;justify-content:space-between;align-items:flex-start;text-align:center;margin-bottom:12px}.republique{font-family:Georgia,serif;font-weight:bold;font-size:18px}.republique small{font:11px Arial;display:block;margin-top:12px;max-width:330px}.inspection{font-weight:bold;font-size:14px}.inspection h2{font-size:20px;margin:24px 0 12px}.meta{border:1px solid #111;margin-bottom:5px;font-size:11px}.meta div{padding:3px 6px;border-bottom:1px solid #111}.meta div:last-child{border:0}.meta span{float:right;margin-right:8%}table{border-collapse:collapse;width:100%;font-size:9px}th,td{border:1px solid #111;padding:5px 4px;text-align:left}th{background:#dce8c8;text-align:center;font-style:italic}td:nth-child(1),td:nth-child(4),td:nth-child(7){text-align:center}footer{display:flex;justify-content:space-between;margin:24px 35px 0;font-size:12px}footer div{text-align:center}.page-number{position:absolute;bottom:0;right:0}@media screen{body{padding:18px;background:#eee}.sheet{background:white;padding:12mm;margin:0 auto 18px;max-width:297mm;min-height:190mm;box-shadow:0 2px 12px #0002}}";
  const printAffectationDocument = (fonction) => {
    const labels = {Surveillant:"AFFECTATION DES SURVEILLANTS",Conseiller:"AFFECTATION DES CONSEILLERS D’ORIENTATION SCOLAIRE ET PROFESSIONNELLE",Chef:"AFFECTATION DES CHEFS DE CENTRE",Secretaire:"AFFECTATION DES SECRETAIRES DE CENTRE DE PASSATION"};
    const rows = affectations.filter(a=>a.fonction===fonction);
    if (!rows.length) { setNotice("Aucune affectation enregistrée pour ce document."); return; }
    const esc = v => String(v ?? "").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const grouped = [...new Set(rows.map(a=>a.centre))].sort((a,b)=>a.localeCompare(b,"fr"));
    const body = grouped.map((name,idx)=>{
      const list=rows.filter(a=>a.centre===name);
      const centre=centres.find(x=>x.nom===name)||{};
      if(fonction==="Surveillant") return list.map((a,i)=>'<tr><td>'+String(idx+1).padStart(2,"0")+'.</td><td>'+esc(centre.codeProvince||"")+esc(centre.pool||"")+esc(centre.code||"")+'</td><td>'+esc(name)+'</td><td>'+(i+1)+'. &nbsp; '+esc(a.nom)+'</td><td>'+esc(a.sexe)+'</td><td>'+esc(a.provenance)+'</td></tr>').join("");
      const a=list[0];
      return '<tr><td>'+String(idx+1).padStart(2,"0")+'.</td><td>'+esc(centre.codeProvince||"")+esc(centre.pool||"")+esc(centre.code||"")+'</td><td>'+esc(name)+'</td><td>'+esc(a.nom)+'</td><td>'+esc(a.sexe)+'</td><td>'+esc(a.provenance)+'</td></tr>';
    }).join("");
    const title=labels[fonction];
    const html='<!doctype html><html><head><meta charset="utf-8"><title>'+title+'</title><style>@page{size:A4 portrait;margin:15mm}*{box-sizing:border-box}body{font-family:"Times New Roman",serif;color:#111;font-size:12px;margin:0}.head{display:flex;justify-content:space-between;align-items:flex-start;height:115px}.rep{font-size:25px;font-weight:bold;text-align:center;width:42%;line-height:1.15}.rep small{display:block;font-size:11px;font-weight:normal;margin-top:15px}.ig{text-align:center;font-weight:bold;font-size:13px}.title{text-align:center;font-weight:bold;font-size:17px;margin:8px 0 22px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #222;padding:6px 5px}th{text-align:center;font-weight:bold}td{vertical-align:middle}.sign-date{text-align:right;margin-top:35px}.committee{text-align:center;font-weight:bold;margin:35px 0 65px}.sign{display:flex;justify-content:space-between;margin-top:40px;text-align:center;font-weight:bold}.sign div{width:40%}.sign span{display:block;margin-top:45px;text-decoration:underline}@media print{tr{break-inside:avoid}}</style></head><body><div class="head"><div class="rep">République<br>Démocratique du<br>Congo<small>Ministère de l’Éducation nationale et nouvelle Citoyenneté</small></div><div class="ig">INSPECTION GENERALE<br>TENASOSP 2026</div></div><div class="title">'+title+'</div><table><thead><tr><th>N°</th><th>CODE CENTRE</th><th>NOM DU CENTRE</th><th>'+(fonction==="Surveillant"?"SURVEILLANTS":fonction==="Conseiller"?"INTERVENANTS":fonction==="Chef"?"CHEF DE CENTRE":"SECRETAIRE")+'</th><th>SEXE</th><th>PROVENANCE</th></tr></thead><tbody>'+body+'</tbody></table><div class="sign-date">Fait à Kinshasa le, ……./……..2026</div><div class="committee">POUR LE COMITE SOUS PROVINCIAL DE TENASOSP 2026</div><div class="sign"><div>L’Inspool MALUKU 4<span>KIFUTI Benjamin<br>Vice – Président</span></div><div>Le Sous – Proved MALUKU 4<span>MANSO Eau Benite</span></div></div></body></html>';
    const w=window.open("","_blank"); if(!w){setNotice("Autorisez les fenêtres pop-up pour imprimer.");return;} w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),700);
  };
  const visibleNavigation = sessionUser?.role === "chef"
    ? navigation.filter(x => ["Listes nominales", "Palmarès reçu"].includes(x.label))
    : navigation.filter(x => x.label !== "Palmarès reçu");

  if (authChecking) return <div style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:20}}>Vérification de la session TENASOSP…</div>;
  if (!sessionUser) return <div style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:20,background:"#f3f6fb"}}><div className="panel" style={{width:"min(100%,460px)",padding:28}}><div className="brand" style={{marginBottom:24}}><div className="brand-mark"><GraduationCap size={25}/></div><div><strong>TENASOSP</strong><span>MANAGEMENT</span></div></div><h2>Connexion</h2><p className="subtitle">Accédez à votre espace selon votre rôle.</p><form className="form-grid" onSubmit={login}><label>Adresse e-mail<input required type="email" value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} placeholder="Votre adresse e-mail"/></label><label>Mot de passe<input required type="password" value={loginPassword} onChange={e=>setLoginPassword(e.target.value)}/></label><button className="primary-button" type="submit">Se connecter</button></form>{loginError && <p style={{color:"#b42318"}}>{loginError}</p>}</div></div>;

  return (
    <div className="app-shell">
      <aside className={menuOpen ? "sidebar open" : "sidebar"}>
        <div className="brand"><div className="brand-mark"><GraduationCap size={25} /></div><div><strong>TENASOSP</strong><span>MANAGEMENT</span></div></div>
        <div className="side-caption">MENU PRINCIPAL</div>
        <nav>{visibleNavigation.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => nav(label)}><Icon size={19}/><span>{label}</span></button>)}</nav>
        <div className="sidebar-bottom"><button className="nav-item" onClick={() => nav("Paramètres")}><Settings size={19}/><span>Paramètres</span></button><div className="secure-note"><ShieldCheck size={17}/><span>Accès sécurisé<br/>Gestion par rôles</span></div></div>
      </aside>
      <main className="main-area">
        <header className="topbar"><button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}><Menu/></button><div className="breadcrumb">TENASOSP <span>/</span> {active}</div><div className="top-actions"><button className="icon-button" aria-label="Notifications"><Bell size={19}/><i/></button><div className="profile"><div className="avatar">{sessionUser.role === "admin" ? "AD" : "CE"}</div><div className="profile-text"><b>{sessionUser.name}</b><span>{sessionUser.role === "admin" ? "Administrateur" : sessionUser.establishment}</span></div><button className="secondary-button" onClick={logout}>Déconnexion</button></div></div></header>
        <section className="content">
          <div className="welcome-row"><div><p className="eyebrow">ESPACE D'ADMINISTRATION</p><h1>{active}</h1><p className="subtitle">Plateforme intégrée de gestion de l'examen national TENASOSP.</p></div><div className="session-chip"><CalendarDays size={16}/> Session d'examen <b>2026–2027</b></div></div>
          <div className="notice"><ShieldCheck size={20}/><div><b>État du projet</b><span>{notice}</span></div></div>
          {active === "Tableau de bord" && <Dashboard centres={centres.length} candidates={candidates.length} onNav={nav}/>}
          {active === "Centres d'examen" && <section className="panel module-panel">
            <div className="panel-title"><div><h3>Centres d'examen</h3><p>Créez d'abord un centre. Ensuite, entrez dans sa fiche pour consulter les établissements qui lui sont rattachés.</p></div><button className="primary-button" onClick={() => {setShowCentreForm(!showCentreForm);setSelectedCentreDetail("");}}><Plus size={16}/> Nouveau centre</button></div>
            {showCentreForm && <form className="form-grid" onSubmit={addCentre}>
              <label>Province<select required value={centreForm.province} onChange={e=>{const p=provinces.find(x=>x.id===e.target.value);setCentreForm({...centreForm,province:e.target.value,codeProvince:p?.code||"",pool:""});}}><option value="">Choisir une province</option>{provinces.map(p=><option key={p.id} value={p.id}>{p.nom} — {p.code}</option>)}</select></label>
              <label>Pool<select required value={centreForm.pool} onChange={e=>setCentreForm({...centreForm,pool:e.target.value})}><option value="">Choisir un pool</option>{pools.filter(p=>p.province_id===centreForm.province).map(p=><option key={p.id} value={p.id}>{p.nom} — {p.code}</option>)}</select></label>
              {[["nom","Nom du centre"],["code","Code centre"],["implantation","Implantation"],["commune","Commune du centre"],["hote","École hôte"]].map(([key,label])=><label key={key}>{label}<input required value={centreForm[key]} onChange={e=>setCentreForm({...centreForm,[key]:e.target.value})}/></label>)}
              <button className="primary-button" type="submit" disabled={!pools.length}>Enregistrer le centre</button>
            </form>}
            {!selectedCentreDetail ? <><div className="table-tools"><b>{centres.length} centre(s) créé(s)</b><span>Cliquez sur un centre pour ouvrir sa liste d'établissements.</span></div><div className="quick-grid">{centres.map(c=>{const nb=etablissements.filter(e=>e.centre===c.nom).length;return <button className="quick-item" key={c.nom} onClick={()=>{setSelectedCentreDetail(c.nom);setShowCentreForm(false);}}><div className="quick-icon"><Building2 size={20}/></div><div><b>{c.nom}</b><span>{c.province} · Commune : {c.commune || "Non renseignée"} · {nb} établissement(s)</span></div><span className="quick-arrow">Entrer ›</span></button>;})}</div></> :
            (()=>{const centre=centres.find(c=>c.nom===selectedCentreDetail)||{};const rows=etablissements.filter(e=>e.centre===selectedCentreDetail).sort((a,b)=>(Number(a.ordre)||9999)-(Number(b.ordre)||9999)||a.nom.localeCompare(b.nom,"fr"));return <><div className="button-row" style={{justifyContent:"space-between",flexWrap:"wrap"}}><button className="secondary-button" onClick={()=>setSelectedCentreDetail("")}>← Retour aux centres</button><button className="primary-button" onClick={()=>printCentreEtablissements(selectedCentreDetail)}><Printer size={16}/> Imprimer la liste des établissements</button></div><h3 style={{marginTop:20}}>Centre : {selectedCentreDetail}</h3><p className="subtitle">Province : {centre.province} · Pool : {centre.pool} · Commune : {centre.commune} · Code : {centre.code}</p><div className="table-tools"><b>{rows.length} établissement(s) rattaché(s)</b><span>Les effectifs, filles (F) et garçons (G), sont calculés depuis les listes nominales.</span></div><DataTable headers={["Option","N° ORRD/ORD","Code établissement","Établissements","Commune","Effectifs","F","G","Obs."]} rows={rows.map(e=>{const cs=candidates.filter(k=>k.etablissement===e.nom);const f=cs.filter(k=>(k.sexe||"").toUpperCase()==="F").length;const g=cs.filter(k=>["M","G"].includes((k.sexe||"").toUpperCase())).length;return [e.option,e.ordre,e.codeEtablissement,e.nom,e.commune||centre.commune,cs.length,f,g,e.observations];})}/></>;})()}
          </section>}
          {active === "Listes nominales" && <section className="panel module-panel"><div className="panel-title"><div><h3>{sessionUser.role === "admin" ? "Listes nominales reçues des établissements" : "Ma liste nominale"}</h3><p>{sessionUser.role === "admin" ? "L'administrateur reçoit les listes et identifie chaque candidat par son établissement d'origine." : "Saisissez les candidats de votre établissement puis transmettez la liste à l'administrateur."}</p></div><div className="button-row"><button className="secondary-button" onClick={printNominalList}><Printer size={16}/> Imprimer</button></div></div>
            {sessionUser.role === "chef" ? <>
              <div className="notice"><School size={18}/><div><b>{sessionUser.establishment}</b><span>La liste sera automatiquement identifiée au nom de votre établissement.</span></div></div>
              <form className="form-grid" onSubmit={addCandidate}>{[["nom","Nom"],["postnom","Post-nom"],["prenom","Prénom"],["age","Âge"],["lieu","Lieu de naissance"],["date","Date de naissance"]].map(([key,label])=><label key={key}>{label}<input required type={key==="date"?"date":"text"} value={candidate[key]} onChange={e=>setCandidate({...candidate,[key]:e.target.value})}/></label>)}<label>Sexe<select value={candidate.sexe} onChange={e=>setCandidate({...candidate,sexe:e.target.value})}><option>F</option><option>G</option></select></label><label>Matricule<input value={candidate.matricule} placeholder="Attribué par l'administration" onChange={e=>setCandidate({...candidate,matricule:e.target.value})}/></label><button className="primary-button" type="submit"><Plus size={16}/> Ajouter un candidat à ma liste</button></form>
              <div className="table-tools"><span>{candidates.filter(c=>c.etablissement===sessionUser.establishment).length} candidat(s) dans votre liste</span><span>Transmettre la liste à l'administrateur après saisie.</span></div>
              <DataTable headers={["Nº","Matricule","Nom","Post-nom","Prénom","Sexe","Âge","Lieu naissance","Date naissance"]} rows={candidates.filter(c=>c.etablissement===sessionUser.establishment).sort((a,b)=>[a.nom,a.postnom,a.prenom].join(" ").localeCompare([b.nom,b.postnom,b.prenom].join(" "),"fr")).map((c,i)=>[i+1,c.matricule,c.nom,c.postnom,c.prenom,c.sexe,c.age,c.lieu,c.date])}/>
            </> : <>
              <div className="table-tools"><span>{candidates.length} candidat(s) reçu(s)</span><span>Navigation : Centres → Établissements → Liste nominale</span></div>
              {!selectedReceptionCentre ? <div className="quick-grid">{[...new Set([...centres.map(x=>x.nom),...candidates.map(x=>x.centre||"Centre non affecté")])].map(nom=><button className="quick-item" key={nom} onClick={()=>{setSelectedReceptionCentre(nom);setSelectedReceptionEtablissement("");}}><div className="quick-icon"><Building2 size={20}/></div><div><b>{nom}</b><span>{candidates.filter(x=>(x.centre||"Centre non affecté")===nom).length} candidat(s) reçu(s)</span></div><span className="quick-arrow">›</span></button>)}</div> :
              !selectedReceptionEtablissement ? <><button className="secondary-button" onClick={()=>setSelectedReceptionCentre("")}>← Retour aux centres</button><h3 style={{marginTop:18}}>Centre : {selectedReceptionCentre}</h3><div className="quick-grid">{[...new Set(candidates.filter(x=>(x.centre||"Centre non affecté")===selectedReceptionCentre).map(x=>x.etablissement))].map(nom=><button className="quick-item" key={nom} onClick={()=>setSelectedReceptionEtablissement(nom)}><div className="quick-icon"><School size={20}/></div><div><b>{nom}</b><span>{candidates.filter(x=>(x.centre||"Centre non affecté")===selectedReceptionCentre && x.etablissement===nom).length} candidat(s)</span></div><span className="quick-arrow">›</span></button>)}</div></> :
              <><button className="secondary-button" onClick={()=>setSelectedReceptionEtablissement("")}>← Retour aux établissements</button><h3 style={{marginTop:18}}>{selectedReceptionEtablissement}</h3><p className="subtitle">Centre : {selectedReceptionCentre}</p><DataTable headers={["Nº","Matricule","Nom","Post-nom","Prénom","Sexe","Âge","Lieu naissance","Date naissance"]} rows={candidates.filter(x=>(x.centre||"Centre non affecté")===selectedReceptionCentre && x.etablissement===selectedReceptionEtablissement).sort((a,b)=>[a.nom,a.postnom,a.prenom].join(" ").localeCompare([b.nom,b.postnom,b.prenom].join(" "),"fr")).map((x,i)=>[i+1,x.matricule,x.nom,x.postnom,x.prenom,x.sexe,x.age,x.lieu,x.date])}/></>}
            </>}
          </section>}
          {active === "Palmarès de l'année" && sessionUser.role === "admin" && <section className="panel module-panel">
            <div className="panel-title"><div><h3>Palmarès de l'année</h3><p>Consultez les résultats publiés pour tous les centres de la session. Sélectionnez un centre pour regrouper et imprimer ses palmarès.</p></div></div>
            {!palmaresAnneeCentre ? <div className="quick-grid">{[...new Set([...centres.map(c=>c.nom),...palmares.map(p=>p.centre).filter(Boolean)])].map(nom=><button className="quick-item" key={nom} onClick={()=>setPalmaresAnneeCentre(nom)}><div className="quick-icon"><Building2 size={20}/></div><div><b>{nom}</b><span>{palmares.filter(p=>p.centre===nom).length} résultat(s) publié(s)</span></div><span className="quick-arrow">›</span></button>)}</div> :
            <><div className="button-row"><button className="secondary-button" onClick={()=>setPalmaresAnneeCentre("")}>← Retour aux centres</button><button className="primary-button" onClick={()=>printCentrePalmares(palmaresAnneeCentre)} disabled={!palmares.some(p=>p.centre===palmaresAnneeCentre)}><Printer size={16}/> Imprimer tous les palmarès de ce centre</button></div><h3 style={{marginTop:18}}>Centre : {palmaresAnneeCentre}</h3><DataTable headers={["Établissement","Matricule","Nom complet","Sexe","Pourcentage","1er choix","2e choix","3e choix"]} rows={palmares.filter(p=>p.centre===palmaresAnneeCentre).sort((a,b)=>a.etablissement.localeCompare(b.etablissement,"fr") || [a.nom,a.postnom,a.prenom].join(" ").localeCompare([b.nom,b.postnom,b.prenom].join(" "),"fr")).map(p=>[p.etablissement,p.matricule,[p.nom,p.postnom,p.prenom].join(" "),p.sexe,p.pourcentage,p.choix1,p.choix2,p.choix3])}/></>}
          </section>}
                    {active === "Palmarès reçu" && <section className="panel module-panel"><div className="panel-title"><div><h3>Palmarès reçu</h3><p>Résultats publiés par l’administrateur pour votre établissement.</p></div><button className="secondary-button" onClick={()=>printPalmaresEtablissement(palmares.filter(p=>p.etablissement===sessionUser.establishment),sessionUser.establishment)}><Printer size={16}/> Imprimer</button></div><DataTable headers={["Matricule","Nom complet","Sexe","Pourcentage","1er choix","2e choix","3e choix"]} rows={palmares.filter(p=>p.etablissement===sessionUser.establishment).map(p=>[p.matricule,[p.nom,p.postnom,p.prenom].join(" "),p.sexe,p.pourcentage,p.choix1,p.choix2,p.choix3])}/></section>}
          {active === "Établissements" && <section className="panel module-panel">
            <div className="panel-title"><div><h3>Enregistrement des établissements</h3><p>Enregistrez d'abord les informations administratives de chaque établissement, puis créez séparément le compte de son chef.</p></div></div>
            <form className="form-grid" onSubmit={e=>{
              e.preventDefault();
              const selectedCentre=centres.find(c=>c.nom===etabForm.centre);
              if(!selectedCentre?.id){setNotice("Veuillez d'abord créer et sélectionner un centre enregistré.");return;}
              if(etablissements.some(x=>x.nom.trim().toLowerCase()===etabForm.nom.trim().toLowerCase())){setNotice("Cet établissement existe déjà.");return;}
              const payload={centre_id:selectedCentre.id,option:etabForm.option.trim(),numero_ordre:etabForm.ordre.trim(),code_etablissement:etabForm.codeEtablissement.trim(),nom:etabForm.nom.trim(),matricule:etabForm.matricule.trim(),regime_gestion:etabForm.regime.trim(),code_regime:etabForm.codeRegime.trim(),commune:selectedCentre.commune||"",nom_chef:etabForm.chef.trim(),email_chef:etabForm.emailChef.trim(),observations:etabForm.observations.trim()};
              const {data,error}=await supabase.from("etablissements").insert(payload).select("id").single();
              if(error){setNotice("Impossible d'enregistrer l'établissement : "+error.message);return;}
              setEtablissements(current=>[...current,{...etabForm,id:data.id,centre_id:selectedCentre.id,commune:selectedCentre.commune||""}]);
              setEtabForm({option:"CTEB",ordre:"",codeEtablissement:"",nom:"",matricule:"",regime:"",codeRegime:"",commune:"",centre:"",chef:"",emailChef:"",observations:""});
              setNotice("Établissement enregistré durablement. Vous pouvez maintenant créer séparément le compte de son chef.");
            }}>
              <label>Centre d'examen<select required value={etabForm.centre} onChange={e=>{const centre=centres.find(c=>c.nom===e.target.value);setEtabForm({...etabForm,centre:e.target.value,commune:centre?.commune||""});}}><option value="">Choisir un centre déjà créé</option>{centres.map((c,i)=><option key={i} value={c.nom}>{c.nom} — {c.code}</option>)}</select></label>
              <label>Commune (automatique)<input readOnly value={etabForm.commune} placeholder="Reprise depuis le centre sélectionné"/></label>
              <label>Option<input required value={etabForm.option} onChange={e=>setEtabForm({...etabForm,option:e.target.value})}/></label>
              <label>N° d'ordre<input value={etabForm.ordre} onChange={e=>setEtabForm({...etabForm,ordre:e.target.value})}/></label>
              <label>Code établissement<input required value={etabForm.codeEtablissement} onChange={e=>setEtabForm({...etabForm,codeEtablissement:e.target.value})}/></label>
              <label>Nom de l'établissement<input required value={etabForm.nom} onChange={e=>setEtabForm({...etabForm,nom:e.target.value})}/></label>
              <label>Matricule de l'établissement<input required value={etabForm.matricule} onChange={e=>setEtabForm({...etabForm,matricule:e.target.value})} placeholder="Matricule officiel"/></label>
              <label>Régime de gestion (R.G)<input required value={etabForm.regime} onChange={e=>setEtabForm({...etabForm,regime:e.target.value})}/></label>
              <label>Code du régime de gestion<input required value={etabForm.codeRegime} onChange={e=>setEtabForm({...etabForm,codeRegime:e.target.value})}/></label>
              <label>Nom du chef d’établissement<input required value={etabForm.chef} onChange={e=>setEtabForm({...etabForm,chef:e.target.value})} placeholder="NOM POST-NOM PRÉNOM"/></label>
              <label>E-mail du chef d’établissement<input required type="email" value={etabForm.emailChef} onChange={e=>setEtabForm({...etabForm,emailChef:e.target.value})} placeholder="chef@exemple.com"/></label>
              <label>Observations<input value={etabForm.observations} onChange={e=>setEtabForm({...etabForm,observations:e.target.value})}/></label>
              <button className="primary-button" type="submit"><Plus size={16}/> Enregistrer l'établissement</button>
            </form>
            <div className="table-tools"><b>{etablissements.length} établissement(s) enregistré(s)</b><span>Les effectifs F/G sont calculés à partir des candidats inscrits dans les listes nominales.</span></div>\n            <div className="button-row" style={{marginBottom:16}}><button className="primary-button" onClick={printAllEtablissements}><Printer size={16}/> Imprimer tous les établissements</button></div>
            <DataTable headers={["Option","N° ord.","Code établissement","Établissement","Matricule établissement","R.G","Code R.G","Chef d’établissement","E-mail du chef","Commune","Centre","Effectifs","F","G","Obs."]} rows={etablissements.map(x=>{const cs=candidates.filter(k=>k.etablissement===x.nom);const f=cs.filter(k=>(k.sexe||"").toUpperCase()==="F").length;const g=cs.filter(k=>["M","G"].includes((k.sexe||"").toUpperCase())).length;return [x.option,x.ordre,x.codeEtablissement,x.nom,x.matricule,x.regime,x.codeRegime,x.chef,x.emailChef,x.commune,x.centre,cs.length,f,g,x.observations];})}/>
          </section>}
          {active === "Création des comptes" && <section className="panel module-panel">
            <div className="panel-title"><div><h3>Création des comptes des chefs d'établissement</h3><p>Cette opération est indépendante de l'enregistrement de l'établissement. Sélectionnez une école déjà enregistrée.</p></div></div><div style={{display:"block",width:"100%",margin:"12px 0 22px"}}><button type="button" className="primary-button" style={{display:"flex",width:"100%",justifyContent:"center",alignItems:"center",gap:10,minHeight:54,fontSize:16,fontWeight:800,background:"#1457c5",color:"#fff",border:"2px solid #0b3d91",borderRadius:10}} onClick={printComptesChefs}><Printer size={20}/> IMPRIMER TOUS LES COMPTES</button></div>
            <form className="form-grid" onSubmit={e=>{
              e.preventDefault();
              if(!etablissements.some(x=>x.nom===compteChefForm.etablissement)){setNotice("Sélectionnez un établissement déjà enregistré.");return;}
              if(comptesChefs.some(x=>x.email.toLowerCase()===compteChefForm.email.trim().toLowerCase()||x.identifiant.toLowerCase()===compteChefForm.identifiant.trim().toLowerCase())){setNotice("Cet e-mail ou cet identifiant est déjà utilisé.");return;}
              const etab=etablissements.find(x=>x.nom===compteChefForm.etablissement);
              setComptesChefs([...comptesChefs,{...compteChefForm,role:"chef",name:compteChefForm.chef,establishment:etab.nom}]);
              setCompteChefForm({etablissement:"",chef:"",email:"",identifiant:"",motDePasse:""});
              setNotice("Compte du chef créé dans cette démonstration. Il pourra se connecter avec son e-mail et son mot de passe.");
            }}>
              <label>Établissement<select required value={compteChefForm.etablissement} onChange={e=>{const etab=etablissements.find(x=>x.nom===e.target.value);setCompteChefForm({...compteChefForm,etablissement:e.target.value,chef:etab?.chef||"",email:etab?.emailChef||""});}}><option value="">Choisir un établissement enregistré</option>{etablissements.map(x=><option key={x.nom} value={x.nom}>{x.nom}</option>)}</select></label>
              <label>Chef d’établissement<input readOnly value={compteChefForm.chef} placeholder="Renseigné dans la fiche de l’établissement"/></label>
              <label>E-mail du chef<input readOnly type="email" value={compteChefForm.email} placeholder="Renseigné dans la fiche de l’établissement"/></label>
              <label>Identifiant de connexion<input required value={compteChefForm.identifiant} onChange={e=>setCompteChefForm({...compteChefForm,identifiant:e.target.value})}/></label>
              <label>Mot de passe provisoire<input required type="password" minLength="6" value={compteChefForm.motDePasse} onChange={e=>setCompteChefForm({...compteChefForm,motDePasse:e.target.value})}/></label>
              <button className="primary-button" type="submit" disabled={!etablissements.length}><Plus size={16}/> Créer le compte du chef</button>
            </form>
            \n            <div className="table-wrap"><table><thead><tr>{["Établissement","Chef","E-mail","Identifiant","Fiche"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{comptesChefs.length ? comptesChefs.map((x,i)=><tr key={i}><td>{x.etablissement}</td><td>{x.chef}</td><td>{x.email}</td><td>{x.identifiant}</td><td><button className="secondary-button" onClick={()=>printFicheCompteChef(x)}><Printer size={15}/> Imprimer la fiche</button></td></tr>) : <tr><td colSpan="5" className="table-empty">Aucun compte enregistré.</td></tr>}</tbody></table></div>

          </section>}
          {active === "Provinces & pools" && <section className="panel module-panel">
            <div className="panel-title"><div><h3>Gestion des provinces et des pools</h3><p>Enregistrez d'abord les provinces, puis rattachez chaque pool à sa province. Les données sont conservées dans Supabase.</p></div></div>
            <h3>1. Enregistrer une province</h3>
            <form className="form-grid" onSubmit={addProvince}>
              <label>Nom de la province<input required value={provinceForm.nom} onChange={e=>setProvinceForm({...provinceForm,nom:e.target.value.toUpperCase()})} placeholder="Ex. KINSHASA"/></label>
              <label>Code de la province<input required value={provinceForm.code} onChange={e=>setProvinceForm({...provinceForm,code:e.target.value.trim()})} placeholder="Code officiel"/></label>
              <button className="primary-button" type="submit" disabled={geoSaving}><Plus size={16}/> Enregistrer la province</button>
            </form>
            <div className="table-tools"><b>{provinces.length} province(s) enregistrée(s)</b></div>
            <DataTable headers={["Province","Code"]} rows={provinces.map(p=>[p.nom,p.code])}/>
            <h3 style={{marginTop:28}}>2. Enregistrer un pool</h3>
            <form className="form-grid" onSubmit={addPool}>
              <label>Province de rattachement<select required value={poolForm.provinceId} onChange={e=>setPoolForm({...poolForm,provinceId:e.target.value})}><option value="">Choisir une province</option>{provinces.map(p=><option key={p.id} value={p.id}>{p.nom} — {p.code}</option>)}</select></label>
              <label>Nom du pool<input required value={poolForm.nom} onChange={e=>setPoolForm({...poolForm,nom:e.target.value.toUpperCase()})} placeholder="Ex. POOL SECONDAIRE MALUKU 4"/></label>
              <label>Code du pool<input required value={poolForm.code} onChange={e=>setPoolForm({...poolForm,code:e.target.value.trim()})} placeholder="Code officiel"/></label>
              <button className="primary-button" type="submit" disabled={geoSaving || !provinces.length}><Plus size={16}/> Enregistrer le pool</button>
            </form>
            <div className="table-tools"><b>{pools.length} pool(s) enregistré(s)</b></div>
            <DataTable headers={["Pool","Code","Province"]} rows={pools.map(p=>[p.nom,p.code,provinces.find(x=>x.id===p.province_id)?.nom || "—"])}/>
          </section>}
          {active === "Affectations" && <section className="panel module-panel">
            <div className="panel-title"><div><h3>Affectation des membres dans les centres</h3><p>Enregistrez les surveillants, conseillers, chefs et secrétaires, puis imprimez le document officiel correspondant.</p></div></div>
            <form className="form-grid" onSubmit={e=>{e.preventDefault();const centre=centres.find(x=>x.nom===affectationForm.centre);if(!centre){setNotice("Sélectionnez un centre existant.");return;}if(["Conseiller","Chef","Secretaire"].includes(affectationForm.fonction)&&affectations.some(a=>a.centre===affectationForm.centre&&a.fonction===affectationForm.fonction)){setNotice("Ce centre possède déjà une affectation pour cette fonction. Modifiez la ligne existante ou supprimez-la avant d'en ajouter une autre.");return;}setAffectations([...affectations,{...affectationForm,code:centre.code,province:centre.province,implantation:centre.implantation}]);setAffectationForm({...affectationForm,nom:""});setNotice("Membre affecté au centre.");}}>
              <label>Centre<select required value={affectationForm.centre} onChange={e=>setAffectationForm({...affectationForm,centre:e.target.value})}><option value="">Choisir un centre</option>{centres.map(x=><option key={x.nom} value={x.nom}>{x.nom} — {x.code}</option>)}</select></label>
              <label>Fonction<select value={affectationForm.fonction} onChange={e=>setAffectationForm({...affectationForm,fonction:e.target.value})}><option value="Surveillant">Surveillant</option><option value="Conseiller">Conseiller d’orientation (COSP)</option><option value="Chef">Chef de centre</option><option value="Secretaire">Secrétaire de centre</option></select></label>
              <label>Nom complet<input required value={affectationForm.nom} onChange={e=>setAffectationForm({...affectationForm,nom:e.target.value.toUpperCase()})} placeholder="NOM POST-NOM PRÉNOM"/></label>
              <label>Sexe<select value={affectationForm.sexe} onChange={e=>setAffectationForm({...affectationForm,sexe:e.target.value})}><option value="M">M</option><option value="F">F</option></select></label>
              <label>Provenance<input required value={affectationForm.provenance} onChange={e=>setAffectationForm({...affectationForm,provenance:e.target.value.toUpperCase()})} placeholder="POOL SECONDAIRE, SOUS-DIVISION…"/></label>
              <button className="primary-button" type="submit"><Plus size={16}/> Enregistrer l'affectation</button>
            </form>
            <div className="button-row" style={{marginTop:20,flexWrap:"wrap"}}>{[["Surveillant","Imprimer les surveillants"],["Conseiller","Imprimer les conseillers"],["Chef","Imprimer les chefs de centre"],["Secretaire","Imprimer les secrétaires"]].map(([key,label])=><button className="secondary-button" key={key} onClick={()=>printAffectationDocument(key)}><Printer size={16}/> {label}</button>)}</div>
            <DataTable headers={["Centre","Code centre","Fonction","Nom complet","Sexe","Provenance"]} rows={affectations.map((a,i)=>[a.centre,a.code,a.fonction,a.nom,a.sexe,a.provenance])}/>
          </section>}
          {active === "Personnel" && <Placeholder title="Gestion du personnel" description="Enregistrer les membres du personnel et leurs fonctions pour préparer les affectations." fields={["Nom","Post-nom","Prénom","Sexe","Province","Fonction"]}/>}
          {active === "Publication & palmarès" && <section className="panel module-panel">
            <div className="panel-title"><div><h3>Publication des palmarès</h3><p>Choisissez un centre, puis un établissement, encodez les résultats et publiez-les.</p></div></div>
            {!publicationCentre ? <><h3>1. Choisir un centre</h3><div className="quick-grid">{[...new Set([...centres.map(x=>x.nom),...candidates.map(x=>x.centre||"Centre non affecté")])].map(nom=><button className="quick-item" key={nom} onClick={()=>{setPublicationCentre(nom);setPublicationEtablissement("");setPublication({...publication,recherche:"",matricule:"",nom:"",postnom:"",prenom:"",sexe:"",age:"",lieu:"",date:"",pourcentage:"",choix1:"",choix2:"",choix3:""});}}><div className="quick-icon"><Building2 size={20}/></div><div><b>{nom}</b><span>{candidates.filter(x=>(x.centre||"Centre non affecté")===nom).length} candidat(s)</span></div><span className="quick-arrow">›</span></button>)}</div></> :
            !publicationEtablissement ? <><div className="button-row"><button className="secondary-button" onClick={()=>setPublicationCentre("")}>← Retour aux centres</button><button className="primary-button" onClick={printCentrePalmares} disabled={!palmares.some(p=>p.centre===publicationCentre)}><Printer size={16}/> Imprimer le palmarès complet du centre</button></div><h3 style={{marginTop:18}}>2. Centre : {publicationCentre}</h3><p className="subtitle">Les résultats publiés sont regroupés par établissement. Chaque établissement occupe une page du document du centre.</p><div className="quick-grid">{[...new Set(candidates.filter(x=>(x.centre||"Centre non affecté")===publicationCentre).map(x=>x.etablissement))].map(nom=><button className="quick-item" key={nom} onClick={()=>{setPublicationEtablissement(nom);setPublicationDrafts(d=>d);}}><div className="quick-icon"><School size={20}/></div><div><b>{nom}</b><span>{candidates.filter(x=>(x.centre||"Centre non affecté")===publicationCentre && x.etablissement===nom).length} candidat(s)</span></div><span className="quick-arrow">›</span></button>)}</div></> :
            <><button className="secondary-button" onClick={()=>{setPublicationEtablissement("");setPublication({...publication,recherche:"",matricule:"",nom:"",postnom:"",prenom:"",sexe:"",age:"",lieu:"",date:"",pourcentage:"",choix1:"",choix2:"",choix3:""});}}>← Retour aux établissements</button><h3 style={{marginTop:18}}>3. {publicationEtablissement}</h3><p className="subtitle">Centre : {publicationCentre}. Sélectionnez un candidat dans la liste ci-dessous pour encoder ses résultats.</p>
              <DataTable headers={["Matricule","Nom complet","Sexe","Statut"]} rows={candidates.filter(x=>(x.centre||"Centre non affecté")===publicationCentre && x.etablissement===publicationEtablissement).map(x=>[x.matricule,[x.nom,x.postnom,x.prenom].join(" "),x.sexe,palmares.some(p=>p.matricule===x.matricule)?"Déjà publié":"À traiter"])}/>
              <div className="quick-grid">{candidates.filter(x=>(x.centre||"Centre non affecté")===publicationCentre && x.etablissement===publicationEtablissement).map((x,i)=><button className="quick-item" key={x.matricule||i} onClick={()=>setPublication({recherche:[x.nom,x.postnom,x.prenom].join(" "),matricule:x.matricule,nom:x.nom,postnom:x.postnom,prenom:x.prenom,sexe:x.sexe,age:x.age,lieu:x.lieu,date:x.date,pourcentage:"",choix1:"",choix2:"",choix3:""})}><div className="quick-icon"><Users size={20}/></div><div><b>{[x.nom,x.postnom,x.prenom].join(" ")}</b><span>{x.matricule}</span></div><span className="quick-arrow">Encoder ›</span></button>)}</div>
              <form className="form-grid" onSubmit={e=>{e.preventDefault();if(publicationDrafts.some(p=>p.matricule===publication.matricule && p.etablissement===publicationEtablissement)){setNotice("Ce candidat est déjà enregistré dans le brouillon du palmarès.");return;}setPublicationDrafts([...publicationDrafts,{...publication,centre:publicationCentre,etablissement:publicationEtablissement}]);setPublication({recherche:"",matricule:"",nom:"",postnom:"",prenom:"",sexe:"",age:"",lieu:"",date:"",pourcentage:"",choix1:"",choix2:"",choix3:""});setNotice("Résultat ajouté au brouillon. Cliquez sur Publier le palmarès lorsque la saisie est terminée.");}}>
                <label>Matricule<input readOnly value={publication.matricule}/></label><label>Nom<input readOnly value={publication.nom}/></label><label>Post-nom<input readOnly value={publication.postnom}/></label><label>Prénom<input readOnly value={publication.prenom}/></label><label>Sexe<input readOnly value={publication.sexe}/></label><label>Âge<input readOnly value={publication.age}/></label><label>Lieu de naissance<input readOnly value={publication.lieu}/></label><label>Date de naissance<input readOnly value={publication.date}/></label>
                <label>Pourcentage (%)<input required type="number" min="0" max="100" step="0.01" value={publication.pourcentage} onChange={e=>setPublication({...publication,pourcentage:e.target.value})}/></label><label>1er choix<input required value={publication.choix1} onChange={e=>setPublication({...publication,choix1:e.target.value})}/></label><label>2e choix<input required value={publication.choix2} onChange={e=>setPublication({...publication,choix2:e.target.value})}/></label><label>3e choix<input required value={publication.choix3} onChange={e=>setPublication({...publication,choix3:e.target.value})}/></label>
                <button className="primary-button" type="submit" disabled={!publication.matricule}>Enregistrer dans le brouillon</button></form>
              <h3 style={{marginTop:24}}>Brouillon du palmarès — {publicationEtablissement}</h3><DataTable headers={["Matricule","Nom complet","%","1er choix","2e choix","3e choix"]} rows={publicationDrafts.filter(p=>p.etablissement===publicationEtablissement && p.centre===publicationCentre).map(p=>[p.matricule,[p.nom,p.postnom,p.prenom].join(" "),p.pourcentage,p.choix1,p.choix2,p.choix3])}/>
              <div className="button-row" style={{marginTop:18}}><button className="primary-button" disabled={!publicationDrafts.some(p=>p.etablissement===publicationEtablissement && p.centre===publicationCentre)} onClick={()=>{const batch=publicationDrafts.filter(p=>p.etablissement===publicationEtablissement && p.centre===publicationCentre);setPalmares([...palmares,...batch]);setPublicationDrafts(publicationDrafts.filter(p=>!(p.etablissement===publicationEtablissement && p.centre===publicationCentre)));setNotice("Palmarès publié pour "+publicationEtablissement+". Les résultats sont maintenant disponibles dans Palmarès reçu.");}}>Publier le palmarès de cet établissement</button><button className="secondary-button" onClick={()=>printPalmaresEtablissement(publicationDrafts.filter(p=>p.etablissement===publicationEtablissement && p.centre===publicationCentre),publicationEtablissement)}><Printer size={16}/> Imprimer le brouillon</button></div>
            </>}</section>}
          {active === "Statistiques" && (() => {
            const centresStats = [...new Set(candidates.map(c => c.centre || "Centre non affecté"))].sort((a,b)=>a.localeCompare(b,"fr"));
            const source = candidates.filter(c => (!statCentre || (c.centre || "Centre non affecté") === statCentre) && (!statEtablissement || c.etablissement === statEtablissement));
            const groupes = [...new Set(source.map(c=>c.etablissement))].sort((a,b)=>a.localeCompare(b,"fr"));
            const getStat = c => statistiques[c.matricule] || {presence: palmares.some(p=>p.matricule===c.matricule) ? "Participant" : "À déterminer", avant:"À déterminer", apres:"À déterminer"};
            const count = (rows, sexe, field, value) => rows.filter(c=>(c.sexe||"").toUpperCase()===sexe && getStat(c)[field]===value).length;
            const total = (rows,sexe) => rows.filter(c=>(c.sexe||"").toUpperCase()===sexe).length;
            const setOne = (c,field,value) => setStatistiques(prev=>({...prev,[c.matricule]:{...getStat(c),[field]:value}}));
            const summary = groupes.map((nom,i)=>{const rows=source.filter(c=>c.etablissement===nom);const etab=etablissements.find(e=>e.nom===nom)||{};return {n:i+1,rg:etab.regime||"—",nom,rows};});
            return <section className="panel module-panel">
              <div className="panel-title"><div><h3>Statistiques – Huitième (CTEB)</h3><p>Les effectifs sont calculés automatiquement à partir des listes nominales. Les résultats avant et après délibération restent séparés.</p></div><button className="secondary-button" onClick={()=>window.print()}><Printer size={16}/> Imprimer</button></div>
              <div className="form-grid">
                <label>Centre d'examen<select value={statCentre} onChange={e=>{setStatCentre(e.target.value);setStatEtablissement("");}}><option value="">Tous les centres</option>{centresStats.map(x=><option key={x}>{x}</option>)}</select></label>
                <label>Établissement<select value={statEtablissement} onChange={e=>setStatEtablissement(e.target.value)}><option value="">Tous les établissements</option>{[...new Set(candidates.filter(c=>!statCentre||(c.centre||"Centre non affecté")===statCentre).map(c=>c.etablissement))].sort((a,b)=>a.localeCompare(b,"fr")).map(x=><option key={x}>{x}</option>)}</select></label>
              </div>
              <div style={{overflowX:"auto",marginTop:18}}><table className="data-table"><thead><tr><th>N°</th><th>R.G</th><th>Établissements</th><th>Inscrits F</th><th>Inscrits G</th><th>Participants F</th><th>Participants G</th><th>Réussites avant F</th><th>Réussites avant G</th><th>Réussites après F</th><th>Réussites après G</th><th>Échecs F</th><th>Échecs G</th><th>Absents F</th><th>Absents G</th></tr></thead><tbody>
              {summary.map(g=><tr key={g.nom}><td>{g.n}</td><td>{g.rg}</td><td>{g.nom}</td><td>{total(g.rows,"F")}</td><td>{total(g.rows,"M")}</td><td>{count(g.rows,"F","presence","Participant")}</td><td>{count(g.rows,"M","presence","Participant")}</td><td>{count(g.rows,"F","avant","Réussi")}</td><td>{count(g.rows,"M","avant","Réussi")}</td><td>{count(g.rows,"F","apres","Réussi")}</td><td>{count(g.rows,"M","apres","Réussi")}</td><td>{count(g.rows,"F","apres","Échec")}</td><td>{count(g.rows,"M","apres","Échec")}</td><td>{count(g.rows,"F","presence","Absent")}</td><td>{count(g.rows,"M","presence","Absent")}</td></tr>)}
              {summary.length===0&&<tr><td colSpan="15">Aucun candidat enregistré pour cette sélection.</td></tr>}
              <tr><th colSpan="3">TOTAL</th>{["F","M"].map(s=><th key={"i"+s}>{total(source,s)}</th>)}{["F","M"].map(s=><th key={"p"+s}>{count(source,s,"presence","Participant")}</th>)}{["F","M"].map(s=><th key={"av"+s}>{count(source,s,"avant","Réussi")}</th>)}{["F","M"].map(s=><th key={"ap"+s}>{count(source,s,"apres","Réussi")}</th>)}{["F","M"].map(s=><th key={"ec"+s}>{count(source,s,"apres","Échec")}</th>)}{["F","M"].map(s=><th key={"ab"+s}>{count(source,s,"presence","Absent")}</th>)}</tr>
              </tbody></table></div>
              <h3 style={{marginTop:28}}>Validation des présences et résultats</h3><p>Pour chaque candidat, indiquez sa présence et son résultat à chaque étape. Les totaux ci-dessus se mettent à jour automatiquement.</p>
              <div style={{overflowX:"auto"}}><table className="data-table"><thead><tr><th>Matricule</th><th>Nom complet</th><th>Sexe</th><th>Présence</th><th>Avant délibération</th><th>Après délibération</th></tr></thead><tbody>
              {source.map(c=><tr key={c.matricule}><td>{c.matricule}</td><td>{[c.nom,c.postnom,c.prenom].filter(Boolean).join(" ")}</td><td>{c.sexe}</td><td><select value={getStat(c).presence} onChange={e=>setOne(c,"presence",e.target.value)}><option>À déterminer</option><option>Participant</option><option>Absent</option></select></td><td><select value={getStat(c).avant} onChange={e=>setOne(c,"avant",e.target.value)}><option>À déterminer</option><option>Réussi</option><option>Échec</option></select></td><td><select value={getStat(c).apres} onChange={e=>setOne(c,"apres",e.target.value)}><option>À déterminer</option><option>Réussi</option><option>Échec</option></select></td></tr>)}
              {source.length===0&&<tr><td colSpan="6">Aucun candidat à afficher.</td></tr>}
              </tbody></table></div>
              <p style={{marginTop:12,fontSize:13,color:"#64748b"}}>Remarque : « inscrits » provient des listes nominales. Les autres chiffres sont comptabilisés selon les validations effectuées ici. Les deux colonnes de réussite ne se remplacent pas.</p>
            </section>;
          })()}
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
