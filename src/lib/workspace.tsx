"use client";
import { AccountPanel } from "@/components/account-panel";
import { PlanningChart } from "@/components/charts/planning-chart";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Clock,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  PackageOpen,
  Plus,
  Refrigerator,
  Search,
  Settings,
  ShoppingBasket,
  Store,
  Sun,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  dateKey,
  type FoodKey,
  foodOptions,
  initial,
  makeRecipe,
  type Recipe,
  recipes,
  type State,
} from "./data";
import { groceryDemand, mergeGroceries } from "./groceries";

const nav = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["planner", "Meal planner", CalendarDays],
  ["recipes", "Recipes", BookOpen],
  ["foods", "Food explorer", Search],
  ["groceries", "Groceries", ShoppingBasket],
  ["restaurants", "Restaurants", Store],
  ["pantry", "Pantry", Refrigerator],
  ["leftovers", "Leftovers", PackageOpen],
  ["insights", "Insights", ChartNoAxesCombined],
] as const;
const uid = () => crypto.randomUUID();
export default function Workspace({ section }: { section: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const [modal, setModal] = useState<
    "meal" | "item" | "portion" | "recipe" | null
  >(null);
  const [selected, setSelected] = useState<Recipe>(recipes[0]);
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState("");
  const [grams, setGrams] = useState(150);
  const [formName, setFormName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [date, setDate] = useState(dateKey(new Date()));
  const [category, setCategory] = useState("Lunch");
  const [location, setLocation] = useState("Fridge");
  const [unit, setUnit] = useState("g");
  const dialogRef = useRef<HTMLDivElement>(null);
  const [shareCount, setShareCount] = useState(2);
  const [subtractPantry, setSubtractPantry] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem("halfplate-demo-v1");
        if (raw) setState(JSON.parse(raw));
      } catch {}
      setReady(true);
    });
  }, []);
  useEffect(() => {
    if (ready) {
      localStorage.setItem("halfplate-demo-v1", JSON.stringify(state));
      document.documentElement.dataset.theme = state.theme;
    }
  }, [state, ready]);
  useEffect(() => {
    if (!modal) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModal(null);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [modal]);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const focusable = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          "button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary",
        ) ?? [],
      );
    focusable()[0]?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const nodes = focusable();
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      previous?.focus();
    };
  }, [modal]);
  const catalog = [...recipes, ...(state.customRecipes ?? [])];
  const today = dateKey(new Date());
  const checked = state.groceries.filter((i) => i.checked).length;
  const openMeal = (r: Recipe = recipes[0]) => {
    setSelected(r);
    setGrams(r.yieldGrams);
    setCategory(r.category);
    setDate(today);
    setModal("meal");
  };
  const portion = (r: Recipe) => {
    setSelected(r);
    setGrams(r.yieldGrams);
    setShareCount(2);
    setModal("portion");
  };
  const flash = (s: string) => {
    setNotice(s);
    setTimeout(() => setNotice(""), 3000);
  };
  const generate = () => {
    const demand = groceryDemand(
      state.entries,
      state.pantry,
      subtractPantry,
      catalog,
    );
    setState((s) => ({
      ...s,
      groceries: mergeGroceries(demand, s.groceries, uid),
    }));
    flash("Grocery list updated");
  };
  const addItem = () => {
    if (!formName.trim() || quantity <= 0) return;
    if (section === "groceries")
      setState((s) => ({
        ...s,
        groceries: [
          ...s.groceries,
          { id: uid(), name: formName.trim(), quantity, unit, checked: false },
        ],
      }));
    else if (section === "pantry" || section === "leftovers")
      setState((s) => ({
        ...s,
        [section]: [
          ...s[section],
          { id: uid(), name: formName.trim(), quantity, unit, location, date },
        ],
      }));
    setModal(null);
    setFormName("");
    flash("Item added");
  };
  const title = nav.find((n) => n[0] === section)?.[1] ?? "Settings";
  const navLinks = nav.map(([id, label, Icon]) => (
    <Link
      key={id}
      href={"/" + id}
      onClick={() => setMobile(false)}
      className={section === id ? "nav-link active" : "nav-link"}
    >
      <Icon size={19} strokeWidth={1.7} />
      <span>{label}</span>
    </Link>
  ));
  const dateLabel = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
  const recipeCard = (r: Recipe, selectedGrams = r.yieldGrams) => (
    <button className="recipe-card" key={r.id} onClick={() => portion(r)}>
      <div
        className="recipe-photo"
        style={
          r.image
            ? { backgroundImage: `url(/images/${r.image}.jpg)` }
            : undefined
        }
      >
        <span className="meal-tag">{r.category}</span>
        {!r.image && (
          <div className="ingredient-art">
            <Leaf size={38} />
            <span>{r.ingredients.slice(0, 2).join(" · ")}</span>
          </div>
        )}
        <span className="photo-arrow">
          <ArrowUpRight size={16} />
        </span>
      </div>
      <div className="recipe-info">
        <h3>{r.name}</h3>
        <p>
          <Clock size={14} /> {r.minutes} min <span className="dot">·</span>{" "}
          {r.protein === null
            ? "Protein unknown"
            : ((r.protein * selectedGrams) / r.yieldGrams).toFixed(1) +
              " g protein"}{" "}
          ·{" "}
          {r.fibre === null
            ? "Fibre unknown"
            : ((r.fibre * selectedGrams) / r.yieldGrams).toFixed(1) +
              " g fibre"}
        </p>
      </div>
    </button>
  );
  return (
    <div className="shell">
      <aside className={mobile ? "sidebar shown" : "sidebar"}>
        <Link
          href="/dashboard"
          className="brand"
          onClick={() => setMobile(false)}
        >
          <span className="brand-mark">
            <Utensils size={22} />
          </span>
          <span>
            HalfPlate<span className="brand-period">.</span>
          </span>
        </Link>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Workspace navigation">{navLinks}</nav>
        <div className="sidebar-bottom">
          <Link
            href="/settings"
            className={section === "settings" ? "nav-link active" : "nav-link"}
          >
            <Settings size={19} /> Settings
          </Link>
          <div className="profile">
            <div className="avatar">{state.name.slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{state.name}</strong>
              <small>Demo workspace</small>
            </div>
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <main className="main">
        <header className="topbar">
          <button
            className="mobile-menu icon-btn"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Menu size={22} />
          </button>
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <span className="demo-indicator">
              <span /> Demo workspace
            </span>
            <button
              className="icon-btn"
              aria-label="Toggle color theme"
              onClick={() =>
                setState((s) => ({
                  ...s,
                  theme: s.theme === "dark" ? "light" : "dark",
                }))
              }
            >
              {state.theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <div className="content">
          {section === "dashboard" ? (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <span className="line" /> {dateLabel}
                  </div>
                  <h1>Your food workspace</h1>
                  <p>A flexible plan for the week ahead.</p>
                </div>
                <Button onClick={() => openMeal()}>
                  <Plus size={18} /> Add a meal
                </Button>
              </div>
              <section className="hero">
                <div className="hero-copy">
                  <div className="eyebrow">
                    <Leaf size={16} /> WEEKLY PLANNING
                  </div>
                  <h2>
                    Make room for
                    <br />
                    good food.
                  </h2>
                  <p>
                    Plan meals, use what you have, and keep your kitchen in
                    sync.
                  </p>
                  <Link className="primary" href="/planner">
                    Open meal planner <ArrowRight size={17} />
                  </Link>
                </div>
              </section>
              <div className="stats">
                {[
                  [
                    CalendarDays,
                    "Meals planned",
                    String(state.entries.length),
                    "/planner",
                  ],
                  [
                    ShoppingBasket,
                    "Groceries collected",
                    checked + "/" + state.groceries.length,
                    "/groceries",
                  ],
                  [
                    PackageOpen,
                    "Leftover portions",
                    String(
                      state.leftovers.reduce(
                        (a, b) => a + (b.unit === "servings" ? b.quantity : 0),
                        0,
                      ),
                    ),
                    "/leftovers",
                  ],
                  [
                    Refrigerator,
                    "Pantry items",
                    String(state.pantry.length),
                    "/pantry",
                  ],
                ].map(([Icon, label, value, href]) => {
                  const I = Icon as typeof CalendarDays;
                  return (
                    <Link
                      className="stat"
                      href={String(href)}
                      key={String(label)}
                    >
                      <div className="stat-icon">
                        <I size={19} />
                      </div>
                      <div>
                        <small>{String(label)}</small>
                        <strong>{String(value)}</strong>
                      </div>
                      <ArrowUpRight className="stat-arrow" size={15} />
                    </Link>
                  );
                })}
              </div>
              <div className="section-heading">
                <div>
                  <div className="eyebrow muted">ON THE MENU</div>
                  <h2>Today’s meals</h2>
                </div>
                <Link className="text-link" href="/planner">
                  View planner <ArrowRight size={16} />
                </Link>
              </div>
              <div className="recipe-grid">
                {state.entries
                  .filter((e) => e.date === today)
                  .map((e) => {
                    const r = catalog.find((r) => r.id === e.recipeId);
                    return r
                      ? recipeCard({ ...r, category: e.category }, e.grams)
                      : null;
                  })}
              </div>
              <p className="fine">
                Nutrient estimates use USDA SR Legacy ingredient values.
                Composition varies with ingredients and quantities.
              </p>
            </>
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <span className="line" /> FOOD WORKSPACE
                  </div>
                  <h1>{title}</h1>
                  <p>
                    {
                      (
                        {
                          planner: "Arrange meals around your week.",
                          recipes: "Explore your example recipe collection.",
                          foods:
                            "Explore food composition and serving quantities.",
                          groceries:
                            "Keep your shopping list in sync with your plan.",
                          restaurants:
                            "Record menus and prepare an ordering card.",
                          pantry: "Track the ingredients you have on hand.",
                          leftovers: "Plan another use for prepared food.",
                          insights: "A summary of your planning activity.",
                          settings: "Manage your workspace preferences.",
                        } as Record<string, string>
                      )[section]
                    }
                  </p>
                </div>
                {section === "recipes" && (
                  <Button onClick={() => setModal("recipe")}>
                    <Plus size={18} /> Create recipe
                  </Button>
                )}
                {section === "planner" && (
                  <Button onClick={() => openMeal()}>
                    <Plus size={18} /> Add a meal
                  </Button>
                )}
                {["groceries", "pantry", "leftovers"].includes(section) && (
                  <button
                    className="primary"
                    onClick={() => {
                      setFormName("");
                      setQuantity(1);
                      setUnit(section === "leftovers" ? "servings" : "g");
                      setDate(today);
                      setModal("item");
                    }}
                  >
                    <Plus size={18} /> Add item
                  </button>
                )}
              </div>
              {section === "foods" && <FoodSearch />}
              {section === "recipes" && (
                <>
                  <label className="search-box">
                    <Search size={18} />
                    <input
                      placeholder="Search examples"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <div className="recipe-grid">
                    {catalog
                      .filter((r) =>
                        r.name.toLowerCase().includes(query.toLowerCase()),
                      )
                      .map((r) => recipeCard(r))}
                  </div>
                  <p className="fine">
                    Nutrient estimates use USDA SR Legacy ingredient values.
                  </p>
                </>
              )}
              {section === "planner" && (
                <>
                  <div className="panel">
                    <WeekPicker date={date} onChange={setDate} />
                    <label>
                      Planning date{" "}
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                      />
                    </label>
                    <h2>Planned meals</h2>
                    {state.entries
                      .filter((e) => e.date === date)
                      .map((e) => (
                        <div className="list-row" key={e.id}>
                          <div>
                            <strong>
                              {catalog.find((r) => r.id === e.recipeId)?.name}
                            </strong>
                            <small>
                              {e.category} · {e.grams} g
                            </small>
                          </div>
                          <button
                            className="icon-btn"
                            aria-label="Remove meal"
                            onClick={() =>
                              setState((s) => ({
                                ...s,
                                entries: s.entries.filter((x) => x.id !== e.id),
                              }))
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    {!state.entries.some((e) => e.date === date) && (
                      <p>No meals planned for this date.</p>
                    )}
                    <button
                      className="secondary"
                      onClick={() => {
                        generate();
                        router.push("/groceries");
                      }}
                    >
                      Generate grocery list
                    </button>
                  </div>
                </>
              )}
              {section === "groceries" && (
                <div className="panel">
                  <div className="panel-head">
                    <h2>Shopping list</h2>
                    <button className="secondary" onClick={generate}>
                      Generate from plan
                    </button>
                  </div>
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={subtractPantry}
                      onChange={(e) => setSubtractPantry(e.target.checked)}
                    />{" "}
                    Subtract matching pantry weights when generating
                  </label>
                  <p>
                    {checked} of {state.groceries.length} collected
                  </p>
                  {state.groceries.map((i) => (
                    <div className="list-row" key={i.id}>
                      <label className="check-label">
                        <input
                          type="checkbox"
                          checked={i.checked}
                          onChange={() =>
                            setState((s) => ({
                              ...s,
                              groceries: s.groceries.map((x) =>
                                x.id === i.id
                                  ? { ...x, checked: !x.checked }
                                  : x,
                              ),
                            }))
                          }
                        />
                        {i.name} · {i.quantity} {i.unit}
                      </label>
                      <button
                        className="icon-btn"
                        aria-label={"Remove " + i.name}
                        onClick={() =>
                          setState((s) => ({
                            ...s,
                            groceries: s.groceries.filter((x) => x.id !== i.id),
                          }))
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  <button
                    className="secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        state.groceries
                          .filter((i) => !i.checked)
                          .map((i) => i.name)
                          .join("\n"),
                      );
                      flash("Remaining items copied");
                    }}
                  >
                    Copy remaining
                  </button>
                </div>
              )}
              {(section === "pantry" || section === "leftovers") && (
                <div className="panel">
                  <h2>
                    {section === "pantry"
                      ? "Household inventory"
                      : "Available leftovers"}
                  </h2>
                  {state[section].map((i) => (
                    <div className="list-row" key={i.id}>
                      <div>
                        <strong>{i.name}</strong>
                        <small>
                          {i.quantity} {i.unit} · {i.location} · {i.date}
                        </small>
                      </div>
                      <div className="inline">
                        {section === "leftovers" && (
                          <button
                            className="secondary"
                            disabled={i.quantity < 1}
                            onClick={() =>
                              setState((s) => ({
                                ...s,
                                leftovers: s.leftovers.map((x) =>
                                  x.id === i.id
                                    ? { ...x, quantity: x.quantity - 1 }
                                    : x,
                                ),
                              }))
                            }
                          >
                            Use 1
                          </button>
                        )}
                        <button
                          className="icon-btn"
                          aria-label={"Remove " + i.name}
                          onClick={() =>
                            setState((s) => ({
                              ...s,
                              [section]: s[section].filter(
                                (x) => x.id !== i.id,
                              ),
                            }))
                          }
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                  <p className="fine">
                    Recorded dates are for your reference. Check authoritative
                    food storage guidance and discard food when in doubt.
                  </p>
                </div>
              )}
              {section === "insights" && (
                <div className="panel">
                  <h2>Planning summary</h2>
                  <PlanningChart
                    categories={["Breakfast", "Lunch", "Dinner", "Snack"].map(
                      (category) => ({
                        category,
                        count: state.entries.filter(
                          (e) => e.category === category,
                        ).length,
                      }),
                    )}
                  />
                  {["Breakfast", "Lunch", "Dinner", "Snack"].map((c) => (
                    <div className="list-row" key={c}>
                      <span>{c}</span>
                      <strong>
                        {state.entries.filter((e) => e.category === c).length}{" "}
                        meals
                      </strong>
                    </div>
                  ))}
                  <p>
                    Grocery items collected: {checked} of{" "}
                    {state.groceries.length}
                  </p>
                </div>
              )}
              {section === "settings" && (
                <div className="panel form-stack">
                  <h2>Workspace preferences</h2>
                  <label>
                    Display name
                    <input
                      value={state.name}
                      onChange={(e) =>
                        setState((s) => ({ ...s, name: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    Preferred cuisines
                    <input
                      value={state.cuisines}
                      onChange={(e) =>
                        setState((s) => ({ ...s, cuisines: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    Theme
                    <select
                      value={state.theme}
                      onChange={(e) =>
                        setState((s) => ({
                          ...s,
                          theme: e.target.value as State["theme"],
                        }))
                      }
                    >
                      <option value="dark">Dark</option>
                      <option value="light">Light</option>
                    </select>
                  </label>
                  <p>Changes are saved in this browser.</p>
                </div>
              )}
              {section === "settings" && <AccountPanel />}
              {section === "restaurants" && <RestaurantCard />}
            </>
          )}
        </div>
      </main>
      <nav className="bottom-nav" aria-label="Quick navigation">
        {nav.slice(0, 4).map(([id, label, I]) => (
          <Link
            key={id}
            href={"/" + id}
            className={section === id ? "selected" : ""}
          >
            <I size={19} />
            <span>{label}</span>
          </Link>
        ))}
        <button onClick={() => setMobile(true)}>
          <Menu size={19} />
          <span>More</span>
        </button>
      </nav>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {modal && (
        <MotionConfig reducedMotion="user">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.15 }}
            className="overlay"
            onMouseDown={() => setModal(null)}
          >
            <div
              ref={dialogRef}
              className="dialog"
              role="dialog"
              aria-modal="true"
              aria-label={
                modal === "portion"
                  ? "Portion explorer"
                  : modal === "meal"
                    ? "Add a meal"
                    : modal === "recipe"
                      ? "Recipe studio"
                      : "Add item"
              }
              onMouseDown={(e) => e.stopPropagation()}
            >
              <button
                className="close icon-btn"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <X size={18} />
              </button>
              {modal === "recipe" ? (
                <RecipeEditor
                  onSave={(r) => {
                    setState((s) => ({
                      ...s,
                      customRecipes: [...(s.customRecipes ?? []), r],
                    }));
                    setModal(null);
                    flash("Recipe saved");
                  }}
                />
              ) : modal === "portion" ? (
                <>
                  <h2>{selected.name}</h2>
                  <div
                    className="dialog-photo"
                    style={
                      selected.image
                        ? {
                            backgroundImage: `url(/images/${selected.image}.jpg)`,
                          }
                        : undefined
                    }
                  />
                  <label>
                    Portion quantity · {grams} g
                    <input
                      type="range"
                      min="25"
                      max={Math.max(500, selected.yieldGrams * 2)}
                      step="5"
                      value={grams}
                      onChange={(e) => setGrams(+e.target.value)}
                    />
                  </label>
                  <div className="inline">
                    <button
                      className="secondary"
                      onClick={() => setGrams(selected.yieldGrams)}
                    >
                      Whole
                    </button>
                    <button
                      className="secondary"
                      onClick={() => setGrams(selected.yieldGrams / shareCount)}
                    >
                      Shared
                    </button>
                  </div>
                  <label>
                    People sharing
                    <input
                      type="number"
                      min="2"
                      max="20"
                      value={shareCount}
                      onChange={(e) =>
                        setShareCount(
                          Math.max(2, Math.min(20, +e.target.value || 2)),
                        )
                      }
                    />
                  </label>
                  <p className="fine">
                    Remaining from original yield:{" "}
                    {Math.max(0, selected.yieldGrams - grams).toFixed(1)} g
                  </p>
                  <div className="nutrition">
                    <span>
                      Protein{" "}
                      <strong>
                        {selected.protein === null
                          ? "Unknown"
                          : (
                              (selected.protein * grams) /
                              selected.yieldGrams
                            ).toFixed(1) + " g"}
                      </strong>
                    </span>
                    <span>
                      Fibre{" "}
                      <strong>
                        {selected.fibre === null
                          ? "Unknown"
                          : (
                              (selected.fibre * grams) /
                              selected.yieldGrams
                            ).toFixed(1) + " g"}
                      </strong>
                    </span>
                  </div>
                  <p className="fine">
                    Estimated from USDA SR Legacy ingredient values. Original
                    yield {selected.yieldGrams} g.
                  </p>
                  <div className="inline">
                    <button
                      className="secondary"
                      onClick={() =>
                        setState((s) => ({
                          ...s,
                          favourites: (s.favourites ?? []).includes(selected.id)
                            ? (s.favourites ?? []).filter(
                                (id) => id !== selected.id,
                              )
                            : [...(s.favourites ?? []), selected.id],
                        }))
                      }
                    >
                      {state.favourites?.includes(selected.id)
                        ? "Remove favourite"
                        : "Save favourite"}
                    </button>
                  </div>
                  <p>{selected.instructions}</p>
                  <label>
                    Personal notes
                    <textarea
                      value={state.notes?.[selected.id] ?? ""}
                      onChange={(e) =>
                        setState((s) => ({
                          ...s,
                          notes: { ...s.notes, [selected.id]: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <details>
                    <summary>Ingredients and USDA sources</summary>
                    {selected.components.map((c) => (
                      <p key={c.key}>
                        <a
                          className="text-link"
                          href={`https://fdc.nal.usda.gov/food-details/${c.fdcId}/nutrients`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {c.description}
                        </a>{" "}
                        · {c.grams} g
                      </p>
                    ))}
                  </details>
                  <button
                    className="primary"
                    onClick={() => {
                      setCategory(selected.category);
                      setDate(today);
                      setModal("meal");
                    }}
                  >
                    Add to planner <ArrowRight size={16} />
                  </button>
                </>
              ) : modal === "meal" ? (
                <div className="form-stack">
                  <h2>Add a meal</h2>
                  <label>
                    Recipe
                    <select
                      value={selected.id}
                      onChange={(e) =>
                        setSelected(
                          catalog.find((r) => r.id === e.target.value)!,
                        )
                      }
                    >
                      {catalog.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Date
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </label>
                  <label>
                    Meal category
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {[
                        "Breakfast",
                        "Lunch",
                        "Dinner",
                        "Snack",
                        "Flexible",
                      ].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Quantity (g)
                    <input
                      type="number"
                      min="1"
                      value={grams}
                      onChange={(e) => setGrams(+e.target.value)}
                    />
                  </label>
                  <button
                    className="primary"
                    disabled={!date || grams <= 0}
                    onClick={() => {
                      setState((s) => ({
                        ...s,
                        entries: [
                          ...s.entries,
                          {
                            id: uid(),
                            recipeId: selected.id,
                            date,
                            category,
                            grams,
                          },
                        ],
                      }));
                      setModal(null);
                      flash("Meal added");
                    }}
                  >
                    Save meal
                  </button>
                </div>
              ) : (
                <div className="form-stack">
                  <h2>Add item</h2>
                  <label>
                    Name
                    <input
                      autoFocus
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                    />
                  </label>
                  <label>
                    Quantity
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      value={quantity}
                      onChange={(e) => setQuantity(+e.target.value)}
                    />
                  </label>
                  <label>
                    Unit
                    <input
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                    />
                  </label>
                  {section !== "groceries" && (
                    <>
                      <label>
                        Storage
                        <input
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                        />
                      </label>
                      <label>
                        Date
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                        />
                      </label>
                    </>
                  )}
                  <button className="primary" onClick={addItem}>
                    Save item
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </MotionConfig>
      )}
    </div>
  );
}
function RestaurantCard() {
  const [restaurant, setRestaurant] = useState("");
  const [dish, setDish] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      const raw = localStorage.getItem("halfplate-card");
      if (raw) {
        try {
          const x = JSON.parse(raw);
          setRestaurant(x.restaurant);
          setDish(x.dish);
          setNotes(x.notes);
        } catch {}
      }
    });
  }, []);
  return (
    <div className="panel form-stack">
      <h2>Ordering card</h2>
      <p>Enter details from a published menu or your own notes.</p>
      <label>
        Restaurant
        <input
          value={restaurant}
          onChange={(e) => setRestaurant(e.target.value)}
        />
      </label>
      <label>
        Menu item
        <input value={dish} onChange={(e) => setDish(e.target.value)} />
      </label>
      <label>
        Menu source and notes
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <button
        className="primary"
        disabled={!restaurant || !dish}
        onClick={() => {
          localStorage.setItem(
            "halfplate-card",
            JSON.stringify({ restaurant, dish, notes }),
          );
          setSaved(true);
        }}
      >
        Save ordering card
      </button>
      {saved && <p role="status">Ordering card saved in this browser.</p>}
    </div>
  );
}
function WeekPicker({
  date,
  onChange,
}: {
  date: string;
  onChange: (d: string) => void;
}) {
  const anchor = new Date(date + "T12:00:00");
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - ((anchor.getDay() + 6) % 7));
  const shift = (n: number) => {
    const d = new Date(anchor);
    d.setDate(d.getDate() + n);
    onChange(dateKey(d));
  };
  return (
    <div className="week-picker">
      <div className="panel-head">
        <strong>Week overview</strong>
        <div className="inline">
          <button className="secondary" onClick={() => shift(-7)}>
            Previous
          </button>
          <button className="secondary" onClick={() => shift(7)}>
            Next
          </button>
        </div>
      </div>
      <div className="week-days">
        {Array.from({ length: 7 }, (_, i) => {
          const d = new Date(monday);
          d.setDate(monday.getDate() + i);
          const key = dateKey(d);
          return (
            <button
              key={key}
              aria-pressed={date === key}
              onClick={() => onChange(key)}
            >
              <small>{d.toLocaleDateString("en", { weekday: "short" })}</small>
              <strong>{d.getDate()}</strong>
            </button>
          );
        })}
      </div>
    </div>
  );
}
type FoodResult = { fdcId: number; description: string; type: string };
function FoodSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodResult[]>([]);
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<FoodResult | null>(null);
  async function search(e: React.FormEvent) {
    e.preventDefault();
    setStatus("Searching…");
    setSelected(null);
    try {
      const res = await fetch("/api/foods?q=" + encodeURIComponent(query));
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Search unavailable");
      setResults(body.items);
      setStatus(body.items.length ? "" : "No foods found.");
    } catch (e) {
      setResults([]);
      setStatus(e instanceof Error ? e.message : "Search unavailable");
    }
  }
  return (
    <div className="panel">
      <h2>USDA food database</h2>
      <form className="inline" onSubmit={search}>
        <label className="food-search-label">
          <span className="sr-only">Food name</span>
          <input
            placeholder="Search food names"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            required
          />
        </label>
        <button className="primary">Search</button>
      </form>
      <p role="status">{status}</p>
      {results.map((f) => (
        <button
          key={f.fdcId}
          className="list-row food-result"
          onClick={() => setSelected(f)}
        >
          <span>{f.description}</span>
          <ArrowRight size={16} />
        </button>
      ))}
      {selected && (
        <p>
          <a
            className="text-link"
            href={
              "https://fdc.nal.usda.gov/food-details/" +
              selected.fdcId +
              "/nutrients"
            }
            target="_blank"
            rel="noreferrer"
          >
            View source record {selected.fdcId} <ArrowUpRight size={16} />
          </a>
        </p>
      )}
      <p className="fine">
        FoodData Central records require a configured and imported database.
      </p>
    </div>
  );
}
function RecipeEditor({ onSave }: { onSave: (r: Recipe) => void }) {
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [category, setCategory] = useState("Lunch");
  const [minutes, setMinutes] = useState(20);
  const [parts, setParts] = useState<{ key: FoodKey; grams: number }[]>([
    { key: "yogurt", grams: 100 },
  ]);
  const valid =
    !!name.trim() &&
    !!instructions.trim() &&
    minutes > 0 &&
    parts.every((p) => Number.isFinite(p.grams) && p.grams > 0);
  return (
    <div className="form-stack">
      <h2>Recipe studio</h2>
      <label>
        Recipe name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={200}
        />
      </label>
      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {["Breakfast", "Lunch", "Dinner", "Snack", "Flexible"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Preparation time (minutes)
        <input
          type="number"
          min="1"
          value={minutes}
          onChange={(e) => setMinutes(+e.target.value)}
        />
      </label>
      <strong>Ingredients</strong>
      {parts.map((p, i) => (
        <div className="ingredient-editor" key={i}>
          <label>
            USDA food
            <select
              value={p.key}
              onChange={(e) =>
                setParts((a) =>
                  a.map((v, j) =>
                    j === i ? { ...v, key: e.target.value as FoodKey } : v,
                  ),
                )
              }
            >
              {foodOptions.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.description}
                </option>
              ))}
            </select>
          </label>
          <label>
            Grams
            <input
              type="number"
              min="0.1"
              step="any"
              value={p.grams}
              onChange={(e) =>
                setParts((a) =>
                  a.map((v, j) =>
                    j === i ? { ...v, grams: +e.target.value } : v,
                  ),
                )
              }
            />
          </label>
          <button
            className="icon-btn"
            aria-label="Remove ingredient"
            disabled={parts.length === 1}
            onClick={() => setParts((a) => a.filter((_, j) => i !== j))}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button
        className="secondary"
        onClick={() => setParts((a) => [...a, { key: "oil", grams: 5 }])}
      >
        <Plus size={16} /> Add ingredient
      </button>
      <label>
        Preparation instructions
        <textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
      </label>
      <button
        className="primary"
        disabled={!valid}
        onClick={() =>
          onSave(
            makeRecipe(
              uid(),
              name.trim(),
              category,
              instructions.trim(),
              minutes,
              parts,
            ),
          )
        }
      >
        Save recipe
      </button>
    </div>
  );
}
