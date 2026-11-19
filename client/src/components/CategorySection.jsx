import { Link } from 'react-router-dom'
import {
  Sparkles,
  Frame,
  Flower2,
  Armchair,
  Lightbulb,
  Speaker,
  PartyPopper,
  Tent,
  ArrowUpRight,
} from 'lucide-react'
import PageContainer from './ui/PageContainer.jsx'
import SectionHeading from './ui/SectionHeading.jsx'
import Button from './ui/Button.jsx'

const ICON_MAP = {
  Sparkles,
  Frame,
  Flower2,
  Armchair,
  Lightbulb,
  Speaker,
  PartyPopper,
  Tent,
}

function CategorySection({ categories = [] }) {
  return (
    <section
      id="categories"
      aria-labelledby="marketplace-categories-heading"
      className="py-14 sm:py-18 bg-slate-50 border-b border-slate-200/80"
    >
      <PageContainer>
        <SectionHeading
          id="marketplace-categories-heading"
          eyebrow="Event Essentials Categories"
          title="Everything You Need to Set Up an Event"
          description="Explore event products and equipment organized by category. Compare prices across verified suppliers for outright purchase, second-hand resale, or scheduled rental periods."
          action={
            <Button to="/categories" variant="secondary" size="sm">
              <span>All Categories</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((category) => {
            const IconComponent = ICON_MAP[category.iconName] || Sparkles

            return (
              <Link
                key={category.id}
                to={`/categories?type=${category.slug}`}
                className="group bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-indigo-300 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between space-y-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5 mb-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${category.accent}`}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-700 transition-colors">
                      {category.listingMode}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors mb-1">
                    {category.name}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {category.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-500">
                    {category.itemCountLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                    <span>Explore</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </PageContainer>
    </section>
  )
}

export default CategorySection
