type IconProps = { size?: number };

const iconPaths: Record<string, string> = {
  LayoutDashboard: "M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z",
  Warehouse: "M3 10 12 3l9 7v11H3z M7 21v-8h10v8 M9 17h2m2 0h2",
  ShoppingBasket: "M3 10h18l-2 11H5z M2 7h20 M8 7l4-4 4 4 M8 12v5m4-5v5m4-5v5",
  Package: "m12 3 9 5-9 5-9-5z M3 8v9l9 5 9-5V8 M12 13v9",
  Truck:
    "M3 6h12v12H3z M15 10h4l3 4v4h-7z M7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  Users:
    "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  Settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 2.94-.08-.02a1.7 1.7 0 0 0-1.75.62l-.04.07h-3.4l-.04-.07a1.7 1.7 0 0 0-1.75-.62l-.08.02-1.7-2.94.06-.06A1.7 1.7 0 0 0 9.6 15l-.08-.04v-3.4l.08-.04a1.7 1.7 0 0 0-.34-1.88l-.06-.06 1.7-2.94.08.02a1.7 1.7 0 0 0 1.75-.62l.04-.07h3.4l.04.07a1.7 1.7 0 0 0 1.75.62l.08-.02 1.7 2.94-.06.06A1.7 1.7 0 0 0 19.4 11l.08.04v3.4z",
  Bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  Search: "m21 21-4.3-4.3 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0",
  Plus: "M12 5v14 M5 12h14",
  ArrowUpRight: "M7 17 17 7 M7 7h10v10",
  MapPin:
    "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
  Sprout:
    "M12 22V12 M12 14c-5 0-8-3-8-8 5 0 8 3 8 8 M12 10c0-5 3-8 8-8 0 5-3 8-8 8",
  TrendingUp: "m3 17 6-6 4 4 8-8 M15 7h6v6",
  Boxes: "m12 3 9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5 M12 13v4",
  Clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M12 6v6l4 2",
  ChevronRight: "m9 18 6-6-6-6",
  Leaf: "M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-7 10-16z M4 21c3-5 7-8 12-11",
};

const createIcon = (name: keyof typeof iconPaths) => {
  const Icon = ({ size = 24 }: IconProps) => (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
  Icon.displayName = name;
  return Icon;
};

const LayoutDashboard = createIcon("LayoutDashboard");
const Warehouse = createIcon("Warehouse");
const ShoppingBasket = createIcon("ShoppingBasket");
const Package = createIcon("Package");
const Truck = createIcon("Truck");
const Users = createIcon("Users");
const Settings = createIcon("Settings");
const Bell = createIcon("Bell");
const Search = createIcon("Search");
const Plus = createIcon("Plus");
const ArrowUpRight = createIcon("ArrowUpRight");
const MapPin = createIcon("MapPin");
const Sprout = createIcon("Sprout");
const TrendingUp = createIcon("TrendingUp");
const Boxes = createIcon("Boxes");
const Clock = createIcon("Clock");
const ChevronRight = createIcon("ChevronRight");
const Leaf = createIcon("Leaf");

const inventory = [
  {
    crop: "Potato",
    variety: "Grade A",
    location: "Janakpur",
    quantity: "12,500 KG",
    price: "NPR 35",
    status: "Available",
    color: "bg-amber-100 text-amber-800",
    icon: "🥔",
  },
  {
    crop: "Onion",
    variety: "Grade A",
    location: "Bardibas",
    quantity: "8,200 KG",
    price: "NPR 42",
    status: "Available",
    color: "bg-purple-100 text-purple-800",
    icon: "🧅",
  },
  {
    crop: "Tomato",
    variety: "Grade B",
    location: "Malangwa",
    quantity: "4,500 KG",
    price: "NPR 55",
    status: "Available",
    color: "bg-red-100 text-red-800",
    icon: "🍅",
  },
];

const menu = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Cold Storages", icon: Warehouse },
  { label: "Inventory", icon: Package },
  { label: "Marketplace", icon: ShoppingBasket },
  { label: "Bookings", icon: Truck },
  { label: "Users", icon: Users },
  { label: "Settings", icon: Settings },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f5f7f4] text-slate-800">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-5 lg:flex lg:flex-col">
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-800 text-white">
              <Sprout size={25} />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-green-900">
                Terai Agri
              </h1>
              <p className="text-xs text-slate-500">Supply Marketplace</p>
            </div>
          </div>

          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Main Menu
          </p>

          <nav className="space-y-2">
            {menu.map((item) => (
              <a
                key={item.label}
                href="#"
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  item.active
                    ? "bg-green-800 text-white shadow-md shadow-green-900/10"
                    : "text-slate-600 hover:bg-green-50 hover:text-green-800"
                }`}
              >
                <item.icon size={19} />
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl bg-green-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-green-800">
              <Leaf size={20} />
              <span className="text-sm font-bold">Growing Together</span>
            </div>
            <p className="text-xs leading-5 text-slate-600">
              Connecting Terai farmers, cold storages and wholesale buyers.
            </p>
          </div>
        </aside>

        {/* Main content */}
        <section className="min-w-0 flex-1">
          {/* Top navigation */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 md:px-8">
            <div>
              <p className="text-xs text-slate-500">Terai Agri / Dashboard</p>
              <h2 className="mt-1 text-xl font-bold">Overview</h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                aria-label="Search"
                className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
              >
                <Search size={19} />
              </button>
              <button
                aria-label="Notifications"
                className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
              >
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
              </button>
              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 font-bold text-green-800">
                  A
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-bold">Administrator</p>
                  <p className="text-xs text-slate-500">Super Admin</p>
                </div>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-7 p-5 md:p-8">
            {/* Welcome */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-2 text-sm font-medium text-green-700">
                  MONITOR YOUR AGRICULTURAL BUSINESS
                </p>
                <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
                  Welcome to Terai Agri! 🌱
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Your agricultural supply chain at a glance.
                </p>
              </div>

              <button className="flex items-center gap-2 rounded-xl bg-green-800 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-green-900/10 hover:bg-green-900">
                <Plus size={18} />
                Add New Stock
              </button>
            </div>

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: "Total Stored Stock",
                  value: "25,200 KG",
                  note: "Across all facilities",
                  icon: Boxes,
                },
                {
                  title: "Cold Storage Facilities",
                  value: "08",
                  note: "Registered facilities",
                  icon: Warehouse,
                },
                {
                  title: "Marketplace Listings",
                  value: "24",
                  note: "Active agricultural lots",
                  icon: ShoppingBasket,
                },
                {
                  title: "Registered Users",
                  value: "156",
                  note: "Farmers and buyers",
                  icon: Users,
                },
              ].map((stat) => (
                <div
                  key={stat.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-500">
                      {stat.title}
                    </p>
                    <div className="rounded-xl bg-green-50 p-2.5 text-green-800">
                      <stat.icon size={21} />
                    </div>
                  </div>
                  <h3 className="mt-4 text-2xl font-extrabold">{stat.value}</h3>
                  <p className="mt-1 text-xs text-slate-400">{stat.note}</p>
                </div>
              ))}
            </div>

            {/* Main banner */}
            <div className="overflow-hidden rounded-2xl bg-green-900 p-6 text-white md:p-8">
              <div className="max-w-2xl">
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  TERAI AGRICULTURAL NETWORK
                </span>
                <h2 className="mt-5 text-2xl font-extrabold md:text-3xl">
                  Better Storage. Better Markets. Better Opportunities.
                </h2>
                <p className="mt-3 text-sm leading-6 text-green-100">
                  Connecting agricultural producers, verified cold storage
                  facilities and wholesale buyers across Madhesh and the Terai
                  region.
                </p>
                <button className="mt-5 flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-green-900 hover:bg-green-50">
                  Explore Marketplace
                  <ArrowUpRight size={17} />
                </button>
              </div>
            </div>

            {/* Inventory table and activity */}
            <div className="grid gap-6 xl:grid-cols-3">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white xl:col-span-2">
                <div className="flex items-center justify-between border-b border-slate-100 p-5">
                  <div>
                    <h3 className="font-bold">Recent Inventory</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Latest agricultural stock records
                    </p>
                  </div>
                  <button className="flex items-center gap-1 text-sm font-semibold text-green-800">
                    View all <ChevronRight size={17} />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Crop</th>
                        <th className="px-5 py-4">Location</th>
                        <th className="px-5 py-4">Quantity</th>
                        <th className="px-5 py-4">Price/KG</th>
                        <th className="px-5 py-4">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inventory.map((item) => (
                        <tr
                          key={item.crop}
                          className="border-t border-slate-100"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{item.icon}</span>
                              <div>
                                <p className="font-semibold">{item.crop}</p>
                                <p className="text-xs text-slate-400">
                                  {item.variety}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {item.location}
                          </td>
                          <td className="px-5 py-4 font-semibold">
                            {item.quantity}
                          </td>
                          <td className="px-5 py-4">{item.price}</td>
                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${item.color}`}
                            >
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Activity */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="font-bold">Platform Overview</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Key areas to monitor
                </p>

                <div className="mt-5 space-y-5">
                  {[
                    {
                      icon: TrendingUp,
                      title: "Market Growth",
                      detail: "Monitor active crop listings",
                    },
                    {
                      icon: Clock,
                      title: "Pending Approvals",
                      detail: "Review new registrations",
                    },
                    {
                      icon: Truck,
                      title: "Stock Dispatch",
                      detail: "Manage outgoing inventory",
                    },
                    {
                      icon: MapPin,
                      title: "Regional Network",
                      detail: "Madhesh and Terai coverage",
                    },
                  ].map((item) => (
                    <div key={item.title} className="flex gap-3">
                      <div className="rounded-xl bg-green-50 p-2.5 text-green-800">
                        <item.icon size={19} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
              © 2026 Terai Agri-Supply & Cold Storage Marketplace
              <br />
              Empowering Agriculture Across the Terai Region of Nepal.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
