import { LOCATIONS } from '../src/data/marketsData';
import { FINANCING_PROGRAMS } from '../src/data/financingPrograms';
import { GLOSSARY_TERMS } from '../src/data/glossaryData';

const failures: string[] = [];
const locationIds = new Set<string>();

for (const location of LOCATIONS) {
  if (!location.id || locationIds.has(location.id)) {
    failures.push(`Duplicate or missing location id: ${location.id || '(missing)'}`);
  }
  locationIds.add(location.id);
  if (!location.name || !location.state || !location.tagline) {
    failures.push(`${location.id}: missing name, state, or tagline`);
  }
  if (
    !Number.isFinite(location.medianListingPrice) ||
    location.medianListingPrice <= 0 ||
    !Number.isFinite(location.activeInventory) ||
    location.activeInventory < 0
  ) {
    failures.push(`${location.id}: invalid core housing metrics`);
  }
  if (
    !Number.isFinite(location.listToSaleRatio) ||
    location.listToSaleRatio <= 70 ||
    location.listToSaleRatio >= 130
  ) {
    failures.push(`${location.id}: invalid list-to-sale ratio`);
  }
  for (const submarket of location.submarkets) {
    if (
      !submarket.id ||
      !submarket.name ||
      !Number.isFinite(submarket.heatScore)
    ) {
      failures.push(`${location.id}: invalid submarket ${submarket.id || '(missing)'}`);
    }
  }
  for (const dpa of location.localDpaPrograms) {
    if (!dpa.name || !dpa.agency || !dpa.maxAssistance || !dpa.incomeLimit) {
      failures.push(`${location.id}: incomplete DPA program ${dpa.name || '(missing)'}`);
    }
  }
}

for (const program of FINANCING_PROGRAMS) {
  if (
    !program.id ||
    !program.name ||
    !program.tagline ||
    program.keyFeatures.length === 0 ||
    program.pros.length === 0 ||
    program.cons.length === 0
  ) {
    failures.push(`Invalid financing program: ${program.id || '(missing)'}`);
  }
}

for (const term of GLOSSARY_TERMS) {
  if (
    !term.category ||
    !term.stage ||
    !term.term ||
    !term.definition ||
    !term.comparison ||
    !term.whyItMatters
  ) {
    failures.push(`Invalid glossary term: ${term.term || '(missing)'}`);
  }
}

if (failures.length > 0) {
  throw new Error(`Static data validation failed:\n- ${failures.join('\n- ')}`);
}

console.log(
  `Static data validation passed: ${LOCATIONS.length} locations, ${FINANCING_PROGRAMS.length} financing programs, ${GLOSSARY_TERMS.length} glossary terms`
);
