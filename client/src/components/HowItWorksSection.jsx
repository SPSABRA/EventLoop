import { Search, CalendarCheck, RefreshCw } from 'lucide-react'
import PageContainer from './ui/PageContainer.jsx'
import SectionHeading from './ui/SectionHeading.jsx'
import { HOW_IT_WORKS_STEPS } from '../data/marketplaceData.js'

const STEP_ICONS = [Search, CalendarCheck, RefreshCw]

function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="py-14 sm:py-18 bg-slate-50 border-b border-slate-200/80"
    >
      <PageContainer>
        <SectionHeading
          id="how-it-works-heading"
          eyebrow="Marketplace Workflow"
          title="How EventLoop Works"
          description="Built to make sourcing event equipment convenient, affordable, and sustainable through one centralized rental and resale platform."
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[index] || Search
            return (
              <div
                key={step.stepNumber}
                className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/90 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                      Step {step.stepNumber} • {step.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </PageContainer>
    </section>
  )
}

export default HowItWorksSection
