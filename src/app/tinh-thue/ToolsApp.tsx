'use client';

import { useState, useCallback, useEffect, useLayoutEffect, useMemo, lazy, Suspense, Component, type ReactNode, type MouseEvent } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';

// Critical components - loaded immediately (used on default tab)
import TaxInput from '@/components/TaxInput';
import TaxResult from '@/components/TaxResult';
import TabNavigation, { type TabType, TAB_GROUPS } from '@/components/TabNavigation';
import { findTabGroup, getTabInfo } from '@/lib/tabCatalog';
import { TOOL_META, toolPath, toolHref, tabFromPath, parseToolLocation } from '@/lib/toolPages';
import { TOOL_CONTENT } from '@/lib/toolPageContent';
import { SITE_NAME } from '@/lib/site';
import { SaveShareButton } from '@/components/SaveShare';
import LawInfoModal from '@/components/ui/LawInfoModal';
import LoadingSpinner, { TabLoadingSkeleton, ChartLoadingSkeleton } from '@/components/ui/LoadingSpinner';
import { KeyboardShortcuts, ShortcutHelpHint } from '@/components/ui';

// Lazy-loaded components for better code splitting
const TaxChart = lazy(() => import('@/components/TaxChart'));
const TaxBracketTable = lazy(() => import('@/components/TaxBracketTable'));
const GrossNetConverter = lazy(() => import('@/components/GrossNetConverter'));
const InsuranceBreakdown = lazy(() => import('@/components/InsuranceBreakdown'));
const OtherIncomeInput = lazy(() => import('@/components/OtherIncomeInput'));
const YearlyComparison = lazy(() => import('@/components/YearlyComparison').then(m => ({ default: m.YearlyComparison })));
const EmployerCostCalculator = lazy(() => import('@/components/EmployerCostCalculator'));
const FreelancerComparison = lazy(() => import('@/components/FreelancerComparison').then(m => ({ default: m.FreelancerComparison })));
const SalaryComparison = lazy(() => import('@/components/SalaryComparison').then(m => ({ default: m.SalaryComparison })));
const OvertimeCalculator = lazy(() => import('@/components/OvertimeCalculator'));
const AnnualSettlement = lazy(() => import('@/components/AnnualSettlement').then(m => ({ default: m.AnnualSettlement })));
const TaxLawHistory = lazy(() => import('@/components/TaxLawHistory').then(m => ({ default: m.TaxLawHistory })));
const BonusCalculator = lazy(() => import('@/components/BonusCalculator').then(m => ({ default: m.BonusCalculator })));
const ESOPCalculator = lazy(() => import('@/components/ESOPCalculator').then(m => ({ default: m.ESOPCalculator })));
const PensionCalculator = lazy(() => import('@/components/PensionCalculator'));
const TaxOptimizationTips = lazy(() => import('@/components/TaxOptimizationTips').then(m => ({ default: m.TaxOptimizationTips })));
const TaxPlanningSimulator = lazy(() => import('@/components/TaxPlanningSimulator').then(m => ({ default: m.TaxPlanningSimulator })));
const InheritanceGiftTaxCalculator = lazy(() => import('@/components/InheritanceGiftTaxCalculator').then(m => ({ default: m.InheritanceGiftTaxCalculator })));
const SalarySlipGenerator = lazy(() => import('@/components/SalarySlip').then(m => ({ default: m.SalarySlipGenerator })));
const TaxCalendar = lazy(() => import('@/components/TaxCalendar').then(m => ({ default: m.TaxCalendar })));
const ForeignerTaxCalculator = lazy(() => import('@/components/ForeignerTaxCalculator').then(m => ({ default: m.ForeignerTaxCalculator })));
const SecuritiesTaxCalculator = lazy(() => import('@/components/SecuritiesTaxCalculator').then(m => ({ default: m.SecuritiesTaxCalculator })));
const RentalIncomeTaxCalculator = lazy(() => import('@/components/RentalIncomeTaxCalculator').then(m => ({ default: m.RentalIncomeTaxCalculator })));
const HouseholdBusinessTaxCalculator = lazy(() => import('@/components/HouseholdBusinessTaxCalculator').then(m => ({ default: m.HouseholdBusinessTaxCalculator })));
const RealEstateTransferTaxCalculator = lazy(() => import('@/components/RealEstateTransferTaxCalculator').then(m => ({ default: m.RealEstateTransferTaxCalculator })));
const TaxExemptionChecker = lazy(() => import('@/components/TaxExemptionChecker').then(m => ({ default: m.TaxExemptionChecker })));
const LatePaymentCalculator = lazy(() => import('@/components/LatePaymentCalculator').then(m => ({ default: m.LatePaymentCalculator })));
const BusinessFormComparison = lazy(() => import('@/components/BusinessFormComparison').then(m => ({ default: m.BusinessFormComparison })));
const SeveranceCalculator = lazy(() => import('@/components/SeveranceCalculator').then(m => ({ default: m.SeveranceCalculator })));
const TaxDocumentGenerator = lazy(() => import('@/components/TaxDocumentGenerator').then(m => ({ default: m.TaxDocumentGenerator })));
const VATCalculator = lazy(() => import('@/components/VATCalculator').then(m => ({ default: m.VATCalculator })));
const WithholdingTax = lazy(() => import('@/components/WithholdingTax').then(m => ({ default: m.WithholdingTax })));
const MultiSourceIncome = lazy(() => import('@/components/MultiSourceIncome').then(m => ({ default: m.MultiSourceIncome })));
const TaxTreatyReference = lazy(() => import('@/components/TaxTreatyReference').then(m => ({ default: m.TaxTreatyReference })));
const CoupleTaxOptimizer = lazy(() => import('@/components/CoupleTaxOptimizer').then(m => ({ default: m.CoupleTaxOptimizer })));
const ContentCreatorTax = lazy(() => import('@/components/ContentCreatorTax').then(m => ({ default: m.ContentCreatorTax })));
const CryptoTax = lazy(() => import('@/components/CryptoTax').then(m => ({ default: m.CryptoTax })));
const GoldTaxCalculator = lazy(() => import('@/components/GoldTaxCalculator').then(m => ({ default: m.GoldTaxCalculator })));
const SpecialIncomeTaxCalculator = lazy(() => import('@/components/SpecialIncomeTaxCalculator').then(m => ({ default: m.SpecialIncomeTaxCalculator })));
const TaxDeadlineManager = lazy(() => import('@/components/TaxDeadlineManager'));
const IncomeSummaryDashboard = lazy(() => import('@/components/IncomeSummaryDashboard'));
const RegionComparison = lazy(() => import('@/components/RegionComparison'));
const MonthlyPlanner = lazy(() => import('@/components/MonthlyPlanner'));
const MortgageCalculator = lazy(() => import('@/components/MortgageCalculator').then(m => ({ default: m.MortgageCalculator })));
const CorporateTax = lazy(() => import('@/components/OtherTaxes/CorporateTax').then(m => ({ default: m.CorporateTax })));
const ExciseTax = lazy(() => import('@/components/OtherTaxes/ExciseTax').then(m => ({ default: m.ExciseTax })));
const RegistrationFee = lazy(() => import('@/components/OtherTaxes/RegistrationFee').then(m => ({ default: m.RegistrationFee })));
const LandTax = lazy(() => import('@/components/OtherTaxes/LandTax').then(m => ({ default: m.LandTax })));
const ImportTax = lazy(() => import('@/components/OtherTaxes/ImportTax').then(m => ({ default: m.ImportTax })));
const EnvironmentTax = lazy(() => import('@/components/OtherTaxes/EnvironmentTax').then(m => ({ default: m.EnvironmentTax })));
const SettlementCheck = lazy(() => import('@/components/SettlementCheck').then(m => ({ default: m.SettlementCheck })));
const PayrollBatch = lazy(() => import('@/components/PayrollBatch').then(m => ({ default: m.PayrollBatch })));
const UnemploymentBenefit = lazy(() => import('@/components/UnemploymentBenefit').then(m => ({ default: m.UnemploymentBenefit })));
const TaxChangesOverview = lazy(() => import('@/components/TaxChangesOverview/TaxChangesOverview'));
import Footer from '@/components/Footer';
import {
  calculateNewTax,
  TaxResult as TaxResultType,
  TaxInput as TaxInputType,
  RegionType,
  InsuranceOptions,
  DEFAULT_INSURANCE_OPTIONS,
  SharedTaxState,
  OtherIncomeState,
  DEFAULT_OTHER_INCOME,
  calculateOtherIncomeTax,
  AllowancesState,
} from '@/lib/taxCalculator';
import {
  CalculatorSnapshot,
  EmployerCostTabState,
  FreelancerTabState,
  SalaryComparisonTabState,
  YearlyComparisonTabState,
  OvertimeTabState,
  AnnualSettlementTabState,
  BonusTabState,
  ESOPTabState,
  PensionTabState,
  ForeignerTaxTabState,
  LatePaymentTabState,
  BusinessFormComparisonTabState,
  SeveranceTabState,
  VATTabState,
  DEFAULT_OVERTIME_STATE,
  DEFAULT_ANNUAL_SETTLEMENT_STATE,
  DEFAULT_BONUS_STATE,
  DEFAULT_ESOP_STATE,
  DEFAULT_PENSION_STATE,
  DEFAULT_YEARLY_COMPARISON_STATE,
  DEFAULT_FOREIGNER_TAX_STATE,
  DEFAULT_LATE_PAYMENT_STATE,
  DEFAULT_BUSINESS_FORM_COMPARISON_STATE,
  DEFAULT_FREELANCER_STATE,
  DEFAULT_SEVERANCE_STATE,
  DEFAULT_VAT_STATE,
  WithholdingTaxTabState,
  DEFAULT_WITHHOLDING_TAX_STATE,
  MultiSourceIncomeTabState,
  DEFAULT_MULTI_SOURCE_INCOME_STATE,
  TaxTreatyTabState,
  DEFAULT_TAX_TREATY_STATE,
  CoupleOptimizerTabState,
  DEFAULT_COUPLE_OPTIMIZER_STATE,
  ContentCreatorTabState,
  DEFAULT_CONTENT_CREATOR_STATE,
  CryptoTaxTabState,
  DEFAULT_CRYPTO_TAX_STATE,
  GoldTaxTabState,
  DEFAULT_GOLD_TAX_STATE,
  MonthlyPlannerTabState,
  DEFAULT_MONTHLY_PLANNER_STATE,
  MortgageTabState,
  DEFAULT_MORTGAGE_STATE,
  DEFAULT_EMPLOYER_COST_STATE,
  sanitizeSharedState,
} from '@/lib/snapshotTypes';
import { decodeSnapshot, decodeLegacyURLParams, generateShareURL } from '@/lib/snapshotCodec';
import { createDefaultCompanyOffer } from '@/lib/salaryComparisonCalculator';
import { DEFAULT_INCOME_SUMMARY_INPUT, type IncomeSummaryInput } from '@/lib/incomeSummaryCalculator';

const defaultSharedState: SharedTaxState = {
  grossIncome: 30_000_000,
  dependents: 0,
  otherDeductions: 0,
  hasInsurance: true,
  insuranceOptions: DEFAULT_INSURANCE_OPTIONS,
  region: 1,
  pensionContribution: 0,
  otherIncome: DEFAULT_OTHER_INCOME,
};

// SharedTaxState -> TaxInput (engine tự chặn trần hưu trí tự nguyện)
function toTaxInput(state: SharedTaxState): TaxInputType {
  return {
    grossIncome: state.grossIncome,
    declaredSalary: state.declaredSalary,
    dependents: state.dependents,
    otherDeductions: state.otherDeductions,
    pensionContribution: state.pensionContribution,
    hasInsurance: state.hasInsurance,
    insuranceOptions: state.insuranceOptions,
    region: state.region,
    allowances: state.allowances,
  };
}

// Flatten all tabs from TAB_GROUPS for keyboard navigation
const ALL_TABS = TAB_GROUPS.flatMap(group => group.tabs);

const VALID_TABS: TabType[] = ALL_TABS.map(tab => tab.id);

// A tool chunk that fails to load (offline, or a newer deploy) must not take the typed data down with it
class ToolErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="card mb-8 text-center">
        <p className="text-primary-600 mb-4">Chưa tải được công cụ này. Hãy kiểm tra kết nối mạng rồi tải lại trang.</p>
        <button type="button" onClick={() => window.location.reload()} className="min-h-[44px] px-5 rounded-lg bg-primary-600 text-white font-semibold">
          Tải lại trang
        </button>
      </div>
    );
  }
}

// FAQ and sibling tools, part of the static HTML
function ToolFooterContent({ tab }: { tab: TabType }) {
  const group = findTabGroup(tab)!;
  return (
    <div className="grid gap-8 lg:grid-cols-3 border-t border-line pt-8">
      <section className="lg:col-span-2 min-w-0">
        <h2 className="text-lg font-bold text-primary-700 mb-4">Hỏi nhanh về {getTabInfo(tab)!.label}</h2>
        <dl className="space-y-4">
          {TOOL_CONTENT[tab].faq.map(({ q, a }) => (
            <div key={q}>
              <dt className="font-semibold text-primary-700">{q}</dt>
              <dd className="mt-1 text-sm text-primary-500 max-w-[70ch]">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <nav aria-label="Công cụ cùng nhóm" className="min-w-0">
        <h2 className="text-lg font-bold text-primary-700 mb-2 sm:mb-4">Cùng nhóm {group.label}</h2>
        <ul className="flex flex-wrap gap-x-4 sm:gap-y-2">
          {group.tabs.filter((t) => t.id !== tab).map((t) => (
            <li key={t.id}>
              <a href={toolHref(t.id)} className="inline-flex items-center min-h-[44px] sm:min-h-0 text-sm text-primary-600 hover:underline underline-offset-4">
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export default function ToolsApp({ initialTab }: { initialTab: TabType }) {
  // The prop is right on a hard load; the URL is checked again after mount (see below)
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLawInfoOpen, setIsLawInfoOpen] = useState(false);

  // Shared state across all tabs
  const [sharedState, setSharedState] = useState<SharedTaxState>(defaultSharedState);

  // Tab-specific states (lifted from individual tab components)
  const [employerCostState, setEmployerCostState] = useState<EmployerCostTabState>(DEFAULT_EMPLOYER_COST_STATE);
  const [freelancerState, setFreelancerState] = useState<FreelancerTabState>(DEFAULT_FREELANCER_STATE);
  const [salaryComparisonState, setSalaryComparisonState] = useState<SalaryComparisonTabState>({
    companies: [
      createDefaultCompanyOffer('company-1', 'Công ty A'),
      createDefaultCompanyOffer('company-2', 'Công ty B'),
    ],
    useNewLaw: true,
  });
  const [yearlyState, setYearlyState] = useState<YearlyComparisonTabState>(DEFAULT_YEARLY_COMPARISON_STATE);
  const [overtimeState, setOvertimeState] = useState<OvertimeTabState>(DEFAULT_OVERTIME_STATE);
  const [annualSettlementState, setAnnualSettlementState] = useState<AnnualSettlementTabState>(DEFAULT_ANNUAL_SETTLEMENT_STATE);
  const [bonusState, setBonusState] = useState<BonusTabState>(DEFAULT_BONUS_STATE);
  const [esopState, setEsopState] = useState<ESOPTabState>(DEFAULT_ESOP_STATE);
  const [pensionState, setPensionState] = useState<PensionTabState>(DEFAULT_PENSION_STATE);
  const [foreignerTaxState, setForeignerTaxState] = useState<ForeignerTaxTabState>(DEFAULT_FOREIGNER_TAX_STATE);
  const [latePaymentState, setLatePaymentState] = useState<LatePaymentTabState>(DEFAULT_LATE_PAYMENT_STATE);
  const [businessFormComparisonState, setBusinessFormComparisonState] = useState<BusinessFormComparisonTabState>(DEFAULT_BUSINESS_FORM_COMPARISON_STATE);
  const [severanceState, setSeveranceState] = useState<SeveranceTabState>(DEFAULT_SEVERANCE_STATE);
  const [vatState, setVatState] = useState<VATTabState>(DEFAULT_VAT_STATE);
  const [withholdingTaxState, setWithholdingTaxState] = useState<WithholdingTaxTabState>(DEFAULT_WITHHOLDING_TAX_STATE);
  const [multiSourceIncomeState, setMultiSourceIncomeState] = useState<MultiSourceIncomeTabState>(DEFAULT_MULTI_SOURCE_INCOME_STATE);
  const [taxTreatyState, setTaxTreatyState] = useState<TaxTreatyTabState>(DEFAULT_TAX_TREATY_STATE);
  const [coupleOptimizerState, setCoupleOptimizerState] = useState<CoupleOptimizerTabState>(DEFAULT_COUPLE_OPTIMIZER_STATE);
  const [contentCreatorState, setContentCreatorState] = useState<ContentCreatorTabState>(DEFAULT_CONTENT_CREATOR_STATE);
  const [cryptoTaxState, setCryptoTaxState] = useState<CryptoTaxTabState>(DEFAULT_CRYPTO_TAX_STATE);
  const [goldTaxState, setGoldTaxState] = useState<GoldTaxTabState>(DEFAULT_GOLD_TAX_STATE);
  const [incomeSummaryState, setIncomeSummaryState] = useState<IncomeSummaryInput>(DEFAULT_INCOME_SUMMARY_INPUT);
  const [monthlyPlannerState, setMonthlyPlannerState] = useState<MonthlyPlannerTabState>(DEFAULT_MONTHLY_PLANNER_STATE);
  const [mortgageState, setMortgageState] = useState<MortgageTabState>(DEFAULT_MORTGAGE_STATE);

  // Tăng mỗi lần nạp bản lưu/đặt lại để dựng lại nội dung tab
  const [loadCounter, setLoadCounter] = useState(0);

  // Kết quả thuế luôn suy ra từ sharedState (kể cả khi nạp snapshot/URL ở tab bất kỳ)
  const newResult = useMemo<TaxResultType>(
    () => calculateNewTax(toTaxInput(sharedState)),
    [sharedState]
  );

  // Handler for loading a snapshot (defined early to avoid hoisting issues)
  const handleLoadSnapshot = useCallback((snapshot: CalculatorSnapshot) => {
    setLoadCounter((n) => n + 1);
    setSharedState(sanitizeSharedState(snapshot.sharedState));
    if (VALID_TABS.includes(snapshot.activeTab as TabType)) setActiveTab(snapshot.activeTab as TabType);
    setEmployerCostState(snapshot.tabs.employerCost);
    setFreelancerState(snapshot.tabs.freelancer);
    setSalaryComparisonState(snapshot.tabs.salaryComparison);
    setYearlyState(snapshot.tabs.yearlyComparison);
    if (snapshot.tabs.overtime) {
      setOvertimeState(snapshot.tabs.overtime);
    }
    if (snapshot.tabs.annualSettlement) {
      setAnnualSettlementState(snapshot.tabs.annualSettlement);
    }
    if (snapshot.tabs.bonus) {
      setBonusState(snapshot.tabs.bonus);
    }
    if (snapshot.tabs.esop) {
      setEsopState(snapshot.tabs.esop);
    }
    if (snapshot.tabs.pension) {
      setPensionState(snapshot.tabs.pension);
    }
    if (snapshot.tabs.foreignerTax) {
      setForeignerTaxState(snapshot.tabs.foreignerTax);
    }
    if (snapshot.tabs.latePayment) {
      setLatePaymentState(snapshot.tabs.latePayment);
    }
    if (snapshot.tabs.businessFormComparison) {
      setBusinessFormComparisonState(snapshot.tabs.businessFormComparison);
    }
    if (snapshot.tabs.severance) {
      setSeveranceState(snapshot.tabs.severance);
    }
    if (snapshot.tabs.vat) {
      setVatState(snapshot.tabs.vat);
    }
    if (snapshot.tabs.withholdingTax) {
      setWithholdingTaxState(snapshot.tabs.withholdingTax);
    }
    if (snapshot.tabs.multiSourceIncome) {
      setMultiSourceIncomeState(snapshot.tabs.multiSourceIncome);
    }
    if (snapshot.tabs.taxTreaty) {
      setTaxTreatyState(snapshot.tabs.taxTreaty);
    }
    if (snapshot.tabs.coupleOptimizer) {
      setCoupleOptimizerState(snapshot.tabs.coupleOptimizer);
    }
    if (snapshot.tabs.contentCreator) {
      setContentCreatorState(snapshot.tabs.contentCreator);
    }
    if (snapshot.tabs.cryptoTax) {
      setCryptoTaxState(snapshot.tabs.cryptoTax);
    }
    if (snapshot.tabs.goldTax) {
      setGoldTaxState(snapshot.tabs.goldTax);
    }
    if (snapshot.tabs.monthlyPlanner) {
      setMonthlyPlannerState(snapshot.tabs.monthlyPlanner);
    }
    if (snapshot.tabs.mortgage) {
      setMortgageState(snapshot.tabs.mortgage);
    }
    setIncomeSummaryState(snapshot.tabs.incomeSummary ?? DEFAULT_INCOME_SUMMARY_INPUT);
  }, []);

  // Apply the current URL: tab from the path (or an old hash link), data from the hash
  const applyLocation = useCallback(() => {
    const target = parseToolLocation(window.location.pathname, window.location.hash);
    if (!target) return;
    setActiveTab(target.tab);
    const snapshot = target.encoded ? decodeSnapshot(target.encoded) : null;
    if (!snapshot) return;
    // The first #s= links (December 2025) carried the tab inside the data instead of in the URL
    const ownTab = target.tab === 'calculator' && window.location.hash.startsWith('#s=');
    handleLoadSnapshot(ownTab ? snapshot : { ...snapshot, activeTab: target.tab });
  }, [handleLoadSnapshot]);

  // Layout effect: a component restored by Back/Forward may carry another tool's initialTab
  useLayoutEffect(() => {
    applyLocation();

    // Old ?gross=... links
    const urlState = window.location.hash ? null : decodeLegacyURLParams(window.location.search);
    if (urlState) {
      setSharedState(sanitizeSharedState({ ...defaultSharedState, ...urlState }));
      window.history.replaceState(null, '', window.location.pathname);
    }
    setIsInitialized(true);
  }, [applyLocation]);

  useEffect(() => {
    // Typed or pasted hash links only. Entries this app wrote (marked by Next as __NA) also fire
    // hashchange on Back/Forward, and loading their older data would undo what was typed since.
    const handleHashChange = () => {
      if (window.location.hash && !window.history.state?.__NA) applyLocation();
    };
    // Back/Forward only switches the tool, the data stays as it is now
    const handlePopState = () => {
      const target = parseToolLocation(window.location.pathname, window.location.hash);
      if (target) setActiveTab(target.tab);
    };
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [applyLocation]);

  // pushState keeps this component mounted; Next syncs usePathname with it
  const handleTabChange = useCallback((tab: TabType) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    window.history.pushState(null, '', toolHref(tab));
  }, [activeTab]);

  // Tool links inside the page switch tools in place, so nothing typed is lost. This includes the
  // current tool: Next would otherwise load that route segment and remount the whole app.
  const handleLinkClick = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest('a[href]') as HTMLAnchorElement | null;
    if (!link || link.target || link.hasAttribute('download')) return;
    const href = link.getAttribute('href')!;
    const tab = href.startsWith('#')
      ? VALID_TABS.find((id) => `#${id}` === href)
      : link.origin === window.location.origin && !link.hash
        ? tabFromPath(link.pathname)
        : null;
    if (!tab) return;
    e.preventDefault();
    handleTabChange(tab);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    document.title = `${TOOL_META[activeTab].title} | ${SITE_NAME}`;
  }, [activeTab]);

  // Update shared state and recalculate tax
  const updateSharedState = useCallback((updates: Partial<SharedTaxState>) => {
    setSharedState(prev => ({ ...prev, ...updates }));
  }, []);

  // Handler for TaxInput component (maintains backward compatibility)
  const handleCalculate = useCallback(
    (newInput: {
      grossIncome: number;
      declaredSalary?: number;
      dependents: number;
      otherDeductions: number;
      hasInsurance: boolean;
      insuranceOptions: InsuranceOptions;
      region: RegionType;
      pensionContribution: number;
      allowances?: AllowancesState;
    }) => {
      updateSharedState(newInput);
    },
    [updateSharedState]
  );

  // Handler for other income changes
  const handleOtherIncomeChange = useCallback((otherIncome: OtherIncomeState) => {
    updateSharedState({ otherIncome });
  }, [updateSharedState]);

  // Build current snapshot for save/share
  const currentSnapshot = useMemo<CalculatorSnapshot>(() => ({
    version: 1,
    sharedState,
    activeTab,
    tabs: {
      employerCost: employerCostState,
      freelancer: freelancerState,
      salaryComparison: salaryComparisonState,
      yearlyComparison: yearlyState,
      overtime: overtimeState,
      annualSettlement: annualSettlementState,
      bonus: bonusState,
      esop: esopState,
      pension: pensionState,
      foreignerTax: foreignerTaxState,
      latePayment: latePaymentState,
      businessFormComparison: businessFormComparisonState,
      severance: severanceState,
      vat: vatState,
      withholdingTax: withholdingTaxState,
      multiSourceIncome: multiSourceIncomeState,
      taxTreaty: taxTreatyState,
      coupleOptimizer: coupleOptimizerState,
      contentCreator: contentCreatorState,
      cryptoTax: cryptoTaxState,
      goldTax: goldTaxState,
      monthlyPlanner: monthlyPlannerState,
      mortgage: mortgageState,
      incomeSummary: incomeSummaryState,
    },
    meta: {
      createdAt: Date.now(),
    },
  }), [sharedState, activeTab, employerCostState, freelancerState, salaryComparisonState, yearlyState, overtimeState, annualSettlementState, bonusState, esopState, pensionState, foreignerTaxState, latePaymentState, businessFormComparisonState, severanceState, vatState, withholdingTaxState, multiSourceIncomeState, taxTreatyState, coupleOptimizerState, contentCreatorState, cryptoTaxState, goldTaxState, monthlyPlannerState, mortgageState, incomeSummaryState]);

  // Keep the URL shareable: tool path, plus #~<data> once something differs from the defaults
  useEffect(() => {
    if (!isInitialized) return;
    const timeoutId = setTimeout(() => {
      // Back may already have left the tools while this component is still mounted
      if (tabFromPath(window.location.pathname)) {
        window.history.replaceState(null, '', generateShareURL(currentSnapshot));
      }
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [currentSnapshot, isInitialized]);

  // "Đặt lại": default values, same tool
  const handleReset = useCallback(() => {
    setLoadCounter((n) => n + 1);
    setSharedState(defaultSharedState);
    setEmployerCostState(DEFAULT_EMPLOYER_COST_STATE);
    setFreelancerState(DEFAULT_FREELANCER_STATE);
    setSalaryComparisonState({
      companies: [
        createDefaultCompanyOffer('company-1', 'Công ty A'),
        createDefaultCompanyOffer('company-2', 'Công ty B'),
      ],
      useNewLaw: true,
    });
    setYearlyState(DEFAULT_YEARLY_COMPARISON_STATE);
    setOvertimeState(DEFAULT_OVERTIME_STATE);
    setAnnualSettlementState(DEFAULT_ANNUAL_SETTLEMENT_STATE);
    setBonusState(DEFAULT_BONUS_STATE);
    setEsopState(DEFAULT_ESOP_STATE);
    setPensionState(DEFAULT_PENSION_STATE);
    setForeignerTaxState(DEFAULT_FOREIGNER_TAX_STATE);
    setLatePaymentState(DEFAULT_LATE_PAYMENT_STATE);
    setBusinessFormComparisonState(DEFAULT_BUSINESS_FORM_COMPARISON_STATE);
    setSeveranceState(DEFAULT_SEVERANCE_STATE);
    setVatState(DEFAULT_VAT_STATE);
    setWithholdingTaxState(DEFAULT_WITHHOLDING_TAX_STATE);
    setMultiSourceIncomeState(DEFAULT_MULTI_SOURCE_INCOME_STATE);
    setTaxTreatyState(DEFAULT_TAX_TREATY_STATE);
    setCoupleOptimizerState(DEFAULT_COUPLE_OPTIMIZER_STATE);
    setContentCreatorState(DEFAULT_CONTENT_CREATOR_STATE);
    setCryptoTaxState(DEFAULT_CRYPTO_TAX_STATE);
    setMonthlyPlannerState(DEFAULT_MONTHLY_PLANNER_STATE);
    setMortgageState(DEFAULT_MORTGAGE_STATE);
    setGoldTaxState(DEFAULT_GOLD_TAX_STATE);
    setIncomeSummaryState(DEFAULT_INCOME_SUMMARY_INPUT);

    window.history.replaceState(null, '', toolHref(activeTab));
  }, [activeTab]);

  // Calculate other income tax
  const otherIncomeTax = sharedState.otherIncome
    ? calculateOtherIncomeTax(sharedState.otherIncome)
    : null;

  return (
    <main id="main-content" className="min-h-screen overflow-x-clip" tabIndex={-1} onClickCapture={handleLinkClick}>
      {/* Shared Header */}
      <Header variant="solid" />

      {/* Band tiêu đề - mực phẳng: breadcrumb, H1, đoạn mở đầu */}
      <div className="relative bg-primary-700">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-2 text-xs text-primary-300 mb-1">
              <li>
                <Link href="/" className="inline-flex items-center min-h-[44px] sm:min-h-0 hover:text-white">Trang chủ</Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current={activeTab === 'calculator' ? 'page' : undefined}>
                <a href={toolHref('calculator')} className="inline-flex items-center min-h-[44px] sm:min-h-0 hover:text-white">Tính thuế</a>
              </li>
              {activeTab !== 'calculator' && (
                <>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page" className="text-primary-100">{getTabInfo(activeTab)?.label}</li>
                </>
              )}
            </ol>
          </nav>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            {/* Title Section */}
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-white sm:mt-2">{TOOL_META[activeTab].h1}</h1>
              <p className="mt-2 max-w-[70ch] text-sm sm:text-base text-primary-200">{TOOL_CONTENT[activeTab].lede}</p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-shrink-0 items-center gap-2 sm:gap-3">
              <button
                onClick={handleReset}
                aria-label="Đặt lại các giá trị mặc định"
                className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title="Đặt lại mặc định"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span className="hidden lg:inline text-xs">Đặt lại</span>
              </button>
              <button
                onClick={() => setIsLawInfoOpen(true)}
                aria-label="Xem thông tin luật thuế"
                className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title="Thông tin luật thuế"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="hidden lg:inline text-xs">Luật mới</span>
              </button>
              <SaveShareButton
                snapshot={currentSnapshot}
                onLoadSnapshot={handleLoadSnapshot}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-paper min-h-screen">
        {/* key: nạp bản lưu/đặt lại thì dựng lại các tab (nhiều tab chỉ đọc tabState khi mount) */}
        <div key={loadCounter} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Tab Navigation */}
          <TabNavigation activeTab={activeTab} onTabChange={handleTabChange} />

        {/* Tab Content */}
        <div className="min-h-[60vh]">
        {isInitialized ? (
        <ToolErrorBoundary key={activeTab}>
        {activeTab === 'calculator' && (
          <>
            {/* Main content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <div className="lg:col-span-1">
                <TaxInput
                  onCalculate={handleCalculate}
                  initialValues={sharedState}
                />
              </div>
              <div className="lg:col-span-2">
                <TaxResult
                  result={newResult}
                  otherIncomeTax={otherIncomeTax}
                  declaredSalary={sharedState.declaredSalary}
                />
              </div>
            </div>

            {/* Tax Optimization Tips */}
            <div className="mb-8">
              <Suspense fallback={<TabLoadingSkeleton />}>
                <TaxOptimizationTips
                  input={{
                    grossIncome: sharedState.grossIncome,
                    dependents: sharedState.dependents,
                    hasInsurance: sharedState.hasInsurance,
                    insuranceOptions: sharedState.insuranceOptions,
                    region: sharedState.region,
                    otherDeductions: sharedState.otherDeductions,
                    pensionContribution: sharedState.pensionContribution,
                    allowances: sharedState.allowances,
                    declaredSalary: sharedState.declaredSalary,
                  }}
                />
              </Suspense>
            </div>

            {/* Tax Planning Simulator */}
            <div className="mb-8">
              <Suspense fallback={<TabLoadingSkeleton />}>
                <TaxPlanningSimulator
                  input={{
                    grossIncome: sharedState.grossIncome,
                    dependents: sharedState.dependents,
                    hasInsurance: sharedState.hasInsurance,
                    insuranceOptions: sharedState.insuranceOptions,
                    region: sharedState.region,
                    otherDeductions: sharedState.otherDeductions,
                    pensionContribution: sharedState.pensionContribution,
                    allowances: sharedState.allowances,
                    declaredSalary: sharedState.declaredSalary,
                  }}
                />
              </Suspense>
            </div>

            {/* Inheritance & Gift Tax Calculator */}
            <div className="mb-8">
              <Suspense fallback={<TabLoadingSkeleton />}>
                <InheritanceGiftTaxCalculator />
              </Suspense>
            </div>

            {/* Chart - lazy loaded with chart-specific skeleton */}
            <div className="mb-8">
              <Suspense fallback={<ChartLoadingSkeleton />}>
                <TaxChart dependents={sharedState.dependents} currentIncome={sharedState.grossIncome} />
              </Suspense>
            </div>
          </>
        )}

        {activeTab === 'gross-net' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <GrossNetConverter
                sharedState={sharedState}
                onStateChange={updateSharedState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'employer-cost' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <EmployerCostCalculator
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={employerCostState}
                onTabStateChange={setEmployerCostState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'freelancer' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <FreelancerComparison
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={freelancerState}
                onTabStateChange={setFreelancerState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'salary-compare' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <SalaryComparison
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={salaryComparisonState}
                onTabStateChange={setSalaryComparisonState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'yearly' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <YearlyComparison
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={yearlyState}
                onTabStateChange={setYearlyState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'overtime' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <OvertimeCalculator
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={overtimeState}
                onTabStateChange={setOvertimeState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'annual-settlement' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <AnnualSettlement
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={annualSettlementState}
                onTabStateChange={setAnnualSettlementState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'insurance' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <InsuranceBreakdown
                grossIncome={sharedState.grossIncome}
                region={sharedState.region}
                insuranceOptions={sharedState.insuranceOptions}
                declaredSalary={sharedState.declaredSalary}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'other-income' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <OtherIncomeInput
                otherIncome={sharedState.otherIncome ?? DEFAULT_OTHER_INCOME}
                onChange={handleOtherIncomeChange}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'table' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <TaxBracketTable />
            </Suspense>
          </div>
        )}

        {activeTab === 'bonus-calculator' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <BonusCalculator
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={bonusState}
                onTabStateChange={setBonusState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'esop-calculator' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <ESOPCalculator
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={esopState}
                onTabStateChange={setEsopState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'pension' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <PensionCalculator
                tabState={pensionState}
                onTabStateChange={setPensionState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'foreigner-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <ForeignerTaxCalculator
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={foreignerTaxState}
                onTabStateChange={setForeignerTaxState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'securities' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <SecuritiesTaxCalculator />
            </Suspense>
          </div>
        )}

        {activeTab === 'rental' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <RentalIncomeTaxCalculator />
            </Suspense>
          </div>
        )}

        {activeTab === 'household-business' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <HouseholdBusinessTaxCalculator />
            </Suspense>
          </div>
        )}

        {activeTab === 'vat' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <VATCalculator
                tabState={vatState}
                onTabStateChange={setVatState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'withholding-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <WithholdingTax
                tabState={withholdingTaxState}
                onTabStateChange={setWithholdingTaxState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'multi-source-income' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <MultiSourceIncome
                tabState={multiSourceIncomeState}
                onTabStateChange={setMultiSourceIncomeState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'tax-treaty' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <TaxTreatyReference
                tabState={taxTreatyState}
                onTabStateChange={setTaxTreatyState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'couple-optimizer' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <CoupleTaxOptimizer
                tabState={coupleOptimizerState}
                onTabStateChange={setCoupleOptimizerState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'content-creator' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <ContentCreatorTax />
            </Suspense>
          </div>
        )}

        {activeTab === 'crypto-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <CryptoTax />
            </Suspense>
          </div>
        )}

        {activeTab === 'gold-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <GoldTaxCalculator />
            </Suspense>
          </div>
        )}

        {activeTab === 'special-income' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <SpecialIncomeTaxCalculator />
            </Suspense>
          </div>
        )}

        {activeTab === 'real-estate' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <RealEstateTransferTaxCalculator />
            </Suspense>
          </div>
        )}

        {activeTab === 'exemption-checker' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <TaxExemptionChecker />
            </Suspense>
          </div>
        )}

        {activeTab === 'tax-changes' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <TaxChangesOverview />
            </Suspense>
          </div>
        )}

        {activeTab === 'tax-history' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <TaxLawHistory />
            </Suspense>
          </div>
        )}

        {activeTab === 'tax-calendar' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <TaxCalendar />
            </Suspense>
          </div>
        )}

        {activeTab === 'salary-slip' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <SalarySlipGenerator
                sharedState={sharedState}
                onStateChange={updateSharedState}
                insuranceDetail={newResult.insuranceDetail}
                taxAmount={newResult.taxAmount}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'late-payment' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <LatePaymentCalculator
                tabState={latePaymentState}
                onTabStateChange={setLatePaymentState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'business-form' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <BusinessFormComparison
                tabState={businessFormComparisonState}
                onTabStateChange={setBusinessFormComparisonState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'severance' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <SeveranceCalculator
                tabState={severanceState}
                onTabStateChange={setSeveranceState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'tax-document' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <TaxDocumentGenerator
                sharedState={sharedState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'tax-deadline' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <TaxDeadlineManager />
            </Suspense>
          </div>
        )}

        {activeTab === 'income-summary' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <IncomeSummaryDashboard
                tabState={incomeSummaryState}
                onTabStateChange={setIncomeSummaryState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'region-compare' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <RegionComparison
                sharedState={sharedState}
                onStateChange={updateSharedState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'monthly-planner' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <MonthlyPlanner
                sharedState={sharedState}
                onStateChange={updateSharedState}
                tabState={monthlyPlannerState}
                onTabStateChange={setMonthlyPlannerState}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'corporate-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <CorporateTax />
            </Suspense>
          </div>
        )}

        {activeTab === 'excise-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <ExciseTax />
            </Suspense>
          </div>
        )}

        {activeTab === 'registration-fee' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <RegistrationFee />
            </Suspense>
          </div>
        )}

        {activeTab === 'land-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <LandTax />
            </Suspense>
          </div>
        )}

        {activeTab === 'import-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <ImportTax />
            </Suspense>
          </div>
        )}

        {activeTab === 'environment-tax' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <EnvironmentTax />
            </Suspense>
          </div>
        )}

        {activeTab === 'settlement-check' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <SettlementCheck />
            </Suspense>
          </div>
        )}

        {activeTab === 'payroll-batch' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <PayrollBatch />
            </Suspense>
          </div>
        )}

        {activeTab === 'unemployment-benefit' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <UnemploymentBenefit />
            </Suspense>
          </div>
        )}

        {activeTab === 'mua-nha' && (
          <div className="mb-8">
            <Suspense fallback={<TabLoadingSkeleton />}>
              <MortgageCalculator
                tabState={mortgageState}
                onTabStateChange={setMortgageState}
              />
            </Suspense>
          </div>
        )}
        </ToolErrorBoundary>
        ) : (
          <TabLoadingSkeleton />
        )}
        </div>

        <ToolFooterContent tab={activeTab} />
        </div>
      </div>

      {/* Footer - Full width outside content area */}
      <Footer />

      {/* Law Info Modal */}
      <LawInfoModal isOpen={isLawInfoOpen} onClose={() => setIsLawInfoOpen(false)} />

      {/* Keyboard Shortcuts */}
      <KeyboardShortcuts
        onTabChange={(index) => {
          // Map index (0-8) to tab
          if (index < ALL_TABS.length) {
            handleTabChange(ALL_TABS[index].id as TabType);
          }
        }}
        onSave={() => {
          // Trigger save by copying URL to clipboard
          navigator.clipboard.writeText(generateShareURL(currentSnapshot)).then(
            () => alert('Đã sao chép URL trạng thái vào clipboard'),
            () => alert('Không sao chép được, hãy dùng nút Lưu & Chia sẻ'),
          );
        }}
        totalTabs={Math.min(ALL_TABS.length, 9)}
      />
      <ShortcutHelpHint />
    </main>
  );
}
