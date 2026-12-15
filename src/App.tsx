import React, { useCallback, useEffect, useState } from 'react';
import { getIdTokenResult, onIdTokenChanged, User } from 'firebase/auth';
import { Header, NavSelection } from './components/Header';
import { AccountModal } from './components/AccountModal';
import { auth } from './firebase';
import { EconomicTicker } from './components/EconomicTicker';
import { HomeSummaryView } from './components/views/HomeSummaryView';
import { MarketLowDownView } from './components/views/MarketLowDownView';
import { HousingInventoryView } from './components/views/HousingInventoryView';
import { FinancingOptionsView } from './components/views/FinancingOptionsView';
import { CalculatorsView } from './components/views/CalculatorsView';
import { LearnView } from './components/views/LearnView';
import { ResourcesView } from './components/views/ResourcesView';
import { useLiveMarketData } from './hooks/useLiveMarketData';
import {
  ensureUserProfile,
  listSavedScenarios,
  SavedScenarioRecord,
  UserProfileRecord,
} from './services/userService';
import {
  CalculatorsTab,
  FinancingOptionsTab,
  HousingInventoryTab,
  LearnTab,
  LocationData,
  MarketLowDownTab,
  PrimaryNavSection,
  DepthLevel,
} from './types';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authErrorMessage, setAuthErrorMessage] = useState('');
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(null);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenarioRecord[]>([]);
  const [scenariosLoading, setScenariosLoading] = useState(false);

  const [selectedLocationId, setSelectedLocationId] = useState<string>('las-vegas-nv');
  const [activeSection, setActiveSection] = useState<PrimaryNavSection>('home');
  const [depth, setDepth] = useState<DepthLevel>(() => {
    const saved = window.localStorage.getItem('plotpulse-depth');
    return saved === 'more' || saved === 'dirty' ? saved : 'short';
  });

  // Sub-tab state per primary navigation menu
  const [marketTab, setMarketTab] = useState<MarketLowDownTab>('capital_markets');
  const [inventoryTab, setInventoryTab] = useState<HousingInventoryTab>('supply');
  const [financingTab, setFinancingTab] = useState<FinancingOptionsTab>('loan_programs');
  const [calculatorsTab, setCalculatorsTab] = useState<CalculatorsTab>('rent_vs_own');
  const [learnTab, setLearnTab] = useState<LearnTab>('definitions');

  const syncAccountData = useCallback(
    async (user: User | null) => {
      if (!user) {
        setUserProfile(null);
        setSavedScenarios([]);
        return;
      }

      if (!user.emailVerified) {
        setUserProfile(null);
        setSavedScenarios([]);
        return;
      }

      try {
        const profile = await ensureUserProfile(user, {
          preferredLocationId: selectedLocationId,
          preferredDepth: depth,
        });
        if (profile && auth.currentUser?.uid === user.uid) {
          setUserProfile(profile);
          setSelectedLocationId(profile.preferredLocationId);
          setDepth(profile.preferredDepth);
          window.localStorage.setItem('plotpulse-depth', profile.preferredDepth);
        }

        setScenariosLoading(true);
        const scenarios = await listSavedScenarios(user.uid);
        if (auth.currentUser?.uid === user.uid) {
          setSavedScenarios(scenarios);
        }
      } catch (error) {
        setAuthErrorMessage(
          error instanceof Error ? error.message : 'Unable to sync your saved account data.',
        );
      } finally {
        setScenariosLoading(false);
      }
    },
    [selectedLocationId, depth],
  );

  useEffect(() => {
    let active = true;
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);
      setAuthErrorMessage('');
      setIsAdmin(false);

      if (!user) {
        setUserProfile(null);
        setSavedScenarios([]);
        setAuthLoading(false);
        return;
      }

      try {
        const token = await getIdTokenResult(user);
        if (active && auth.currentUser?.uid === user.uid) {
          setIsAdmin(token.claims.admin === true);
        }
      } catch (error) {
        if (active && auth.currentUser?.uid === user.uid) {
          setIsAdmin(false);
          setAuthErrorMessage(
            error instanceof Error ? error.message : 'Unable to verify your account session.',
          );
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const authUid = authUser?.uid ?? null;
  const authEmailVerified = authUser?.emailVerified ?? false;

  useEffect(() => {
    if (!authLoading && authUser && authEmailVerified) {
      void syncAccountData(authUser);
    }
    // Intentionally keyed on uid & verification status to avoid re-fetching on state toggles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, authUid, authEmailVerified]);

  const market = useLiveMarketData();
  const locations = market.locations;

  if (authLoading) {
    return (
      <div className="plotpulse-theme flex min-h-screen items-center justify-center bg-[#FFF8EE] text-[#1E293B] font-sans">
        <p role="status" className="text-sm font-semibold text-[#475569]">
          Restoring your account session…
        </p>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="plotpulse-theme min-h-screen bg-[#FFF8EE] text-[#1E293B] font-sans">
        <AccountModal
          user={null}
          profile={null}
          scenarios={[]}
          scenariosLoading={false}
          locations={locations}
          selectedLocationId={selectedLocationId}
          depth={depth}
          live30YearRate={market.current30YearRate}
          isAdmin={false}
          required
          onProfileUpdated={() => {
            setAuthUser(auth.currentUser);
            return syncAccountData(auth.currentUser);
          }}
          onScenariosUpdated={() => syncAccountData(auth.currentUser)}
          onApplyLocationAndDepth={(locId, nextDepth) => {
            setSelectedLocationId(locId);
            setDepth(nextDepth);
          }}
        />
      </div>
    );
  }

  const currentLocation: LocationData =
    locations.find((loc) => loc.id === selectedLocationId) || locations[0];

  const activeSubTab =
    activeSection === 'market_low_down'
      ? marketTab
      : activeSection === 'housing_inventory'
      ? inventoryTab
      : activeSection === 'financing_options'
      ? financingTab
      : activeSection === 'calculators'
      ? calculatorsTab
      : activeSection === 'learn'
      ? learnTab
      : '';

  const handleNavigate = ({ section, subTab }: NavSelection) => {
    setActiveSection(section);
    if (section === 'market_low_down' && subTab) {
      setMarketTab(subTab as MarketLowDownTab);
    } else if (section === 'housing_inventory' && subTab) {
      setInventoryTab(subTab as HousingInventoryTab);
    } else if (section === 'financing_options' && subTab) {
      setFinancingTab(subTab as FinancingOptionsTab);
    } else if (section === 'calculators' && subTab) {
      setCalculatorsTab(subTab as CalculatorsTab);
    } else if (section === 'learn' && subTab) {
      setLearnTab(subTab as LearnTab);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDepthChange = (nextDepth: DepthLevel) => {
    setDepth(nextDepth);
    window.localStorage.setItem('plotpulse-depth', nextDepth);
  };

  const handleApplyLocationAndDepth = (locId: string, nextDepth: DepthLevel) => {
    setSelectedLocationId(locId);
    setDepth(nextDepth);
    window.localStorage.setItem('plotpulse-depth', nextDepth);
  };

  return (
    <div className="plotpulse-theme min-h-screen bg-[#FFF8EE] text-[#1E293B] flex flex-col font-sans">
      {/* 1. Top Navigation Menu Bar with Hover/Click Submenus */}
      <Header
        activeSection={activeSection}
        activeSubTab={activeSubTab}
        onNavigate={handleNavigate}
        depth={depth}
        onDepthChange={handleDepthChange}
        onSelectLocation={setSelectedLocationId}
        selectedLocationId={selectedLocationId}
        locations={locations}
        accountLabel={
          authUser?.displayName ||
          userProfile?.displayName ||
          (authUser ? authUser.email || 'Account' : 'Sign in')
        }
        onOpenAccount={() => setAccountOpen(true)}
      />

      {/* 2. Live Market Ticker Bar */}
      {depth === 'dirty' && (
        <EconomicTicker
          indicators={market.indicators}
          sources={market.sources}
          lastUpdated={market.lastUpdated}
          isLoading={market.isLoading}
          isRefreshing={market.isRefreshing}
          onRefreshNow={market.refreshNow}
          onSelectMarketTab={(tab) =>
            handleNavigate({ section: 'market_low_down', subTab: tab })
          }
          onOpenDefinitions={() =>
            handleNavigate({ section: 'learn', subTab: 'definitions' })
          }
        />
      )}

      {/* 4. Dynamic View Content Based on Selected Navigation Menu */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {authErrorMessage && (
          <div
            role="alert"
            className="px-4 py-2.5 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3 text-xs text-red-800"
          >
            <span>{authErrorMessage}</span>
            <button
              type="button"
              onClick={() => setAuthErrorMessage('')}
              className="px-2.5 py-1 bg-red-100 hover:bg-red-200 rounded font-semibold text-red-900 whitespace-nowrap cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {market.errorMessage && (
          <div className="px-4 py-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-200">
            <span>
              Live market feed temporarily unavailable ({market.errorMessage}). Displaying
              baseline reference values.
            </span>
            <button
              type="button"
              onClick={market.refreshNow}
              className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 rounded font-semibold text-amber-100 whitespace-nowrap cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {activeSection === 'home' && (
          <HomeSummaryView
            market={market}
            locations={locations}
            currentLocation={currentLocation}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            onNavigateMarketLowDown={(tab) =>
              handleNavigate({ section: 'market_low_down', subTab: tab })
            }
            onNavigateHousingInventory={(tab) =>
              handleNavigate({ section: 'housing_inventory', subTab: tab })
            }
            depth={depth}
          />
        )}

        {activeSection === 'market_low_down' && (
          <MarketLowDownView
            activeTab={marketTab}
            onChangeTab={setMarketTab}
            market={market}
          />
        )}

        {activeSection === 'housing_inventory' && (
          <HousingInventoryView
            activeTab={inventoryTab}
            onChangeTab={setInventoryTab}
            locations={locations}
            currentLocation={currentLocation}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
          />
        )}

        {activeSection === 'financing_options' && (
          <FinancingOptionsView
            activeTab={financingTab}
            onChangeTab={setFinancingTab}
            locations={locations}
            currentLocation={currentLocation}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            onOpenCalculator={(calcTab) =>
              handleNavigate({ section: 'calculators', subTab: calcTab })
            }
          />
        )}

        {activeSection === 'calculators' && (
          <CalculatorsView
            activeTab={calculatorsTab}
            onChangeTab={setCalculatorsTab}
            locations={locations}
            currentLocation={currentLocation}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            live30YearRate={market.current30YearRate}
          />
        )}

        {activeSection === 'learn' && (
          <LearnView activeTab={learnTab} onChangeTab={setLearnTab} />
        )}

        {activeSection === 'resources' && <ResourcesView />}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="mt-12 border-t border-[#D9E5DF] bg-white/70 py-7 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#1E293B]">
              Plot<span className="text-[#0F766E]">Pulse</span>
            </span>
            <span>·</span>
            <span>Real Estate & Mortgage Market Intelligence Platform</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <button
              type="button"
              onClick={() =>
                handleNavigate({ section: 'market_low_down', subTab: 'capital_markets' })
              }
              className="text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Market Low Down
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() =>
                handleNavigate({ section: 'calculators', subTab: 'side_by_side' })
              }
              className="text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Payment Calculators
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() =>
                handleNavigate({ section: 'learn', subTab: 'definitions' })
              }
              className="text-cyan-400 hover:underline cursor-pointer"
            >
              Definitions & Formulas
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => handleNavigate({ section: 'resources' })}
              className="text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Resources
            </button>
          </div>
        </div>
      </footer>

      {accountOpen && (
        <AccountModal
          user={authUser}
          profile={userProfile}
          scenarios={savedScenarios}
          scenariosLoading={scenariosLoading}
          locations={locations}
          selectedLocationId={selectedLocationId}
          depth={depth}
          live30YearRate={market.current30YearRate}
          isAdmin={isAdmin}
          onClose={() => setAccountOpen(false)}
          onProfileUpdated={async () => {
            setAuthUser(auth.currentUser);
            await syncAccountData(auth.currentUser);
          }}
          onScenariosUpdated={() => syncAccountData(auth.currentUser)}
          onApplyLocationAndDepth={handleApplyLocationAndDepth}
        />
      )}
    </div>
  );
}
