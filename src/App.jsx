import { useState } from "react";
import {
  LayoutDashboard, School, Users, Building2, ClipboardList,
  UserCog, FileCheck2, BarChart3, Settings, Menu, Search,
  Bell, ChevronDown, GraduationCap, CalendarDays, ShieldCheck
} from "lucide-react";

const navigation = [
  { label: "Tableau de bord", icon: LayoutDashboard },
  { label: "Établissements", icon: School },
  { label: "Candidats", icon: Users },
  { label: "Centres d'examen", icon: Building2 },
  { label: "Affectations", icon: ClipboardList },
  { label: "Personnel", icon: UserCog },
  { label: "Résultats & palmarès", icon: FileCheck2 },
  { label: "Rapports", icon: BarChart3 }
];

function App() {
  const [active, setActive] = useState("Tableau de bord");
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className={menuOpen ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={25} /></div>
          <div><strong>TENASOSP</strong><span>MANAGEMENT</span></div>
        </div>
        <div className="side-caption">MENU PRINCIPAL</div>
        <nav>
          {navigation.map(({ label, icon: Icon }) => (
            <button key={label} className={active === label ? "nav-item active" : "nav-item"}
              onClick={() => { setActive(label); setMenuOpen(false); }}>
              <Icon size={19} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item"><Settings size={19}/><span>Paramètres</span></button>
          <div className="secure-note"><ShieldCheck size={17}/><span>Accès sécurisé<br/>Gestion par rôles</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}><Menu /></button>
          <div className="breadcrumb">TENASOSP <span>/</span> {active}</div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Notifications"><Bell size={19}/><i /></button>
            <div className="profile"><div className="avatar">AP</div><div className="profile-text"><b>Administrateur</b><span>Pool pédagogique</span></div><ChevronDown size={16}/></div>
          </div>
        </header>

        <section className="content">
          <div className="welcome-row">
            <div><p className="eyebrow">ESPACE D'ADMINISTRATION</p><h1>{active}</h1><p className="subtitle">Plateforme intégrée de gestion de l'examen national TENASOSP.</p></div>
            <div className="session-chip"><CalendarDays size={16}/> Session d'examen <b>2026–2027</b></div>
          </div>

          <div className="notice"><ShieldCheck size={20}/><div><b>Bienvenue sur TENASOSP MANAGEMENT</b><span>La plateforme centralisera les opérations des établissements, des centres et des équipes d'examen.</span></div></div>

          <div className="section-heading"><div><h2>Vue d'ensemble</h2><p>Les indicateurs seront alimentés après la connexion de la base de données.</p></div><button className="filter-button"><CalendarDays size={16}/> Session actuelle</button></div>

          <div className="stats-grid">
            <Stat icon={School} label="Établissements" value="—" detail="En attente de données"/>
            <Stat icon={Users} label="Candidats inscrits" value="—" detail="Listes à enregistrer"/>
            <Stat icon={Building2} label="Centres d'examen" value="—" detail="Centres à configurer"/>
            <Stat icon={UserCog} label="Agents affectés" value="—" detail="Affectations à réaliser"/>
          </div>

          <div className="lower-grid">
            <div className="panel"><div className="panel-title"><div><h3>Accès rapides</h3><p>Principales opérations de l'administration</p></div></div>
              <div className="quick-grid">
                <Quick icon={School} title="Ajouter un établissement" text="Enregistrer une école"/>
                <Quick icon={Users} title="Gérer les candidats" text="Consulter les listes nominales"/>
                <Quick icon={Building2} title="Créer un centre" text="Configurer les centres"/>
                <Quick icon={ClipboardList} title="Affecter les agents" text="Organiser les équipes"/>
              </div>
            </div>
            <div className="panel activity"><div className="panel-title"><div><h3>Activités récentes</h3><p>Suivi des opérations</p></div></div>
              <div className="empty-state"><div className="empty-icon"><Search size={22}/></div><b>Aucune activité enregistrée</b><span>Les opérations apparaîtront ici après activation des modules.</span></div>
            </div>
          </div>
          <footer>© 2026 TENASOSP MANAGEMENT <span>Plateforme de gestion des examens</span></footer>
        </section>
      </main>
    </div>
  );
}

function Stat({ icon: Icon, label, value, detail }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={20}/></div></div><strong>{value}</strong><small>{detail}</small></div>;
}
function Quick({ icon: Icon, title, text }) {
  return <button className="quick-item"><div className="quick-icon"><Icon size={20}/></div><div><b>{title}</b><span>{text}</span></div><span className="quick-arrow">›</span></button>;
}
export default App;