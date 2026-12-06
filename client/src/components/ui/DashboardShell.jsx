import PageContainer from './PageContainer.jsx'

/**
 * Consistent responsive dashboard layout with sidebar navigation on desktop
 * and scrollable pill tabs on mobile/tablet viewports.
 */
function DashboardShell({
  tabs = [],
  activeTab,
  onTabChange,
  sidebarHeader,
  sidebarFooter,
  header,
  children,
}) {
  return (
    <section className="py-8 sm:py-12">
      <PageContainer className="space-y-6">
        {header}

        {/* Mobile / Tablet Navigation Pills */}
        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {Icon && <Icon className="w-4 h-4 shrink-0" />}
                <span>{tab.label}</span>
                {tab.badge != null && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Desktop Sidebar + Main Content */}
        <div className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
          <aside className="hidden lg:flex flex-col bg-white rounded-2xl border border-slate-200/90 p-3 shadow-2xs sticky top-24 space-y-3">
            {sidebarHeader && (
              <div className="px-2.5 pt-2 pb-3 border-b border-slate-100">
                {sidebarHeader}
              </div>
            )}

            <nav aria-label="Dashboard navigation" className="flex flex-col space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTabChange(tab.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer text-left ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {Icon && (
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-indigo-600' : 'text-slate-400'
                          }`}
                        />
                      )}
                      <span className="truncate">{tab.label}</span>
                    </span>
                    {tab.badge != null && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                          isActive
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>

            {sidebarFooter && (
              <div className="pt-3 border-t border-slate-100 px-1">
                {sidebarFooter}
              </div>
            )}
          </aside>

          <div className="min-w-0 space-y-6">{children}</div>
        </div>
      </PageContainer>
    </section>
  )
}

export default DashboardShell

