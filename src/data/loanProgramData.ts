import { LoanProgramReference } from '../types';

export const LOAN_PROGRAMS: LoanProgramReference[] = [
  {
    "category": "Conventional",
    "program": "Conventional conforming loan",
    "typicalMinimumDown": "3%-5% (first-time buyers can do 3%)",
    "description": "A loan that follows Fannie Mae or Freddie Mac rules and fits under the yearly conforming loan limit.",
    "intendedFor": "The everyday loan for buyers with decent credit and some savings; often seen by sellers as the strongest financed offer.",
    "funFacts": "Fannie Mae was created in 1938 during the Great Depression to keep mortgage money flowing; Freddie Mac followed in 1970. Together they back roughly half of U.S. mortgages."
  },
  {
    "category": "Conventional",
    "program": "Conventional 97",
    "typicalMinimumDown": "3%",
    "description": "A conventional loan with just 3% down for buyers where at least one borrower is a first-time buyer.",
    "intendedFor": "Lets first-timers with good credit put very little down and still get mortgage insurance that can come off later.",
    "funFacts": "\"First-time buyer\" just means not owning a home in the past 3 years, so many past owners qualify."
  },
  {
    "category": "Conventional",
    "program": "Fannie Mae HomeReady",
    "typicalMinimumDown": "3%",
    "description": "Fannie Mae's low-down-payment loan for low-to-moderate income buyers, with an income limit tied to the area.",
    "intendedFor": "Cheaper mortgage insurance and flexible income rules, like counting a boarder's rent.",
    "funFacts": "Income from a roommate or family member living in the home can sometimes help qualify."
  },
  {
    "category": "Conventional",
    "program": "Freddie Mac Home Possible",
    "typicalMinimumDown": "3%",
    "description": "Freddie Mac's version of HomeReady for low-to-moderate income buyers.",
    "intendedFor": "Same idea: 3% down, reduced mortgage insurance, flexible sources for the down payment.",
    "funFacts": "Allows \"sweat equity\" (work done on the home) toward the down payment in some cases."
  },
  {
    "category": "Conventional",
    "program": "Freddie Mac HomeOne",
    "typicalMinimumDown": "3%",
    "description": "A 3%-down Freddie Mac loan for first-time buyers with no income limit.",
    "intendedFor": "Good for first-time buyers who earn too much for Home Possible.",
    "funFacts": "No income cap, but at least one borrower must be a first-time buyer."
  },
  {
    "category": "Conventional",
    "program": "High-balance conforming",
    "typicalMinimumDown": "5%-10%+",
    "description": "A conforming loan in a high-cost county, above the standard limit but below that county's higher cap.",
    "intendedFor": "Lets buyers in pricey areas avoid stricter jumbo rules.",
    "funFacts": "Each county has its own limit, set every year by the FHFA."
  },
  {
    "category": "Conventional",
    "program": "Conventional 2-4 unit (owner-occupied)",
    "typicalMinimumDown": "Often 5%",
    "description": "A conventional loan for a duplex, triplex or fourplex where the buyer lives in one unit.",
    "intendedFor": "Lets buyers \"house hack\": live in one unit and use rent from the others.",
    "funFacts": "Fannie Mae lowered the minimum down payment on owner-occupied 2-4 units to 5% in late 2023."
  },
  {
    "category": "Conventional",
    "program": "Second home loan",
    "typicalMinimumDown": "10%",
    "description": "A conventional loan for a vacation or part-time home the buyer will use themselves.",
    "intendedFor": "Cheaper than investment-property pricing for a true second home.",
    "funFacts": "It can't be a full-time rental, and it's usually expected to be a reasonable distance from the primary home."
  },
  {
    "category": "Conventional",
    "program": "Investment property loan",
    "typicalMinimumDown": "15%-25%",
    "description": "A conventional loan for a rental property the buyer won't live in.",
    "intendedFor": "Lets investors buy rentals with agency-backed rates.",
    "funFacts": "Pricing is higher than for a primary home, and lenders often ask for months of cash reserves."
  },
  {
    "category": "Conventional",
    "program": "Fannie Mae HomeStyle Renovation",
    "typicalMinimumDown": "3%-5%",
    "description": "A conventional loan that adds the cost of repairs or upgrades into one mortgage based on the after-repair value.",
    "intendedFor": "Buy a fixer-upper and finance the remodel in one loan.",
    "funFacts": "Can cover almost any upgrade, including luxury items like pools, unlike FHA 203(k)."
  },
  {
    "category": "Conventional",
    "program": "Freddie Mac CHOICERenovation",
    "typicalMinimumDown": "3%-5%",
    "description": "Freddie Mac's renovation loan, similar to HomeStyle.",
    "intendedFor": "Finance a purchase or refi plus renovations.",
    "funFacts": "Can be used to rebuild after a disaster or to add resilience upgrades, like storm-proofing."
  },
  {
    "category": "Conventional",
    "program": "Fannie Mae MH Advantage / Freddie CHOICEHome",
    "typicalMinimumDown": "3%-5%",
    "description": "Programs for newer, higher-quality manufactured homes built to site-built-like standards.",
    "intendedFor": "Gets manufactured homes conventional-style pricing instead of higher chattel rates.",
    "funFacts": "Qualifying homes have features like pitched roofs and garages to look more like site-built homes."
  },
  {
    "category": "Conventional",
    "program": "Jumbo loan",
    "typicalMinimumDown": "10%-20%",
    "description": "A loan bigger than the conforming limit, so Fannie and Freddie won't buy it.",
    "intendedFor": "For higher-priced homes.",
    "funFacts": "Jumbo rates are sometimes lower than conforming rates because banks compete hard for wealthy clients."
  },
  {
    "category": "Conventional",
    "program": "Super jumbo",
    "typicalMinimumDown": "20%-30%",
    "description": "An extra-large jumbo, often several million dollars or more.",
    "intendedFor": "Luxury homes.",
    "funFacts": "Usually requires big cash reserves and often two appraisals."
  },
  {
    "category": "Government: FHA",
    "program": "FHA 203(b)",
    "typicalMinimumDown": "3.5% (580+ score)",
    "description": "The standard FHA-insured purchase or refinance loan.",
    "intendedFor": "Buyers with lower credit scores, higher debt or smaller down payments.",
    "funFacts": "The FHA was created in 1934 by the National Housing Act; before that, many mortgages required about 50% down and lasted only a few years."
  },
  {
    "category": "Government: FHA",
    "program": "FHA 203(k) (Standard and Limited)",
    "typicalMinimumDown": "3.50%",
    "description": "An FHA loan that rolls renovation costs into the mortgage. Limited covers smaller, non-structural work; Standard covers bigger jobs.",
    "intendedFor": "Buying a home that needs repairs, with one loan.",
    "funFacts": "Standard 203(k) requires a HUD consultant to oversee the project."
  },
  {
    "category": "Government: FHA",
    "program": "FHA Energy Efficient Mortgage (EEM)",
    "typicalMinimumDown": "3.50%",
    "description": "Adds the cost of energy-saving upgrades to an FHA loan without needing extra qualifying.",
    "intendedFor": "Solar, insulation, efficient windows and HVAC.",
    "funFacts": "The upgrades must pay for themselves over time through energy savings."
  },
  {
    "category": "Government: FHA",
    "program": "FHA 203(h) disaster loan",
    "typicalMinimumDown": "0%",
    "description": "An FHA loan for people whose home was destroyed or badly damaged in a declared disaster.",
    "intendedFor": "Helps disaster victims buy or rebuild fast.",
    "funFacts": "Allows 100% financing; buyers have to apply within a set time after the disaster."
  },
  {
    "category": "Government: FHA",
    "program": "FHA streamline refinance",
    "typicalMinimumDown": "N/A (refi)",
    "description": "A fast FHA-to-FHA refinance with little paperwork and often no appraisal.",
    "intendedFor": "Lowers the rate or payment for current FHA owners.",
    "funFacts": "Must show a \"net tangible benefit,\" meaning the new loan has to actually help the borrower."
  },
  {
    "category": "Government: FHA",
    "program": "FHA cash-out refinance",
    "typicalMinimumDown": "N/A (refi)",
    "description": "An FHA refinance that pays off the current loan and gives cash back.",
    "intendedFor": "Tapping equity with lower credit scores.",
    "funFacts": "Generally limited to 80% of the home's value."
  },
  {
    "category": "Government: FHA",
    "program": "FHA Title I loan",
    "typicalMinimumDown": "Varies",
    "description": "A smaller FHA-insured loan for home improvements or manufactured homes.",
    "intendedFor": "Repairs without refinancing the first mortgage.",
    "funFacts": "One of FHA's oldest programs, dating back to 1934."
  },
  {
    "category": "Government: FHA",
    "program": "FHA manufactured home (Title II)",
    "typicalMinimumDown": "3.50%",
    "description": "An FHA loan for a manufactured home on a permanent foundation, financed with the land.",
    "intendedFor": "Affordable path to ownership in manufactured housing.",
    "funFacts": "The home needs its HUD tags and data plate, and a foundation certification."
  },
  {
    "category": "Government: FHA",
    "program": "HUD Good Neighbor Next Door",
    "typicalMinimumDown": "$100 with FHA",
    "description": "A HUD program offering 50% off the list price of certain HUD homes to teachers, police, firefighters and EMTs.",
    "intendedFor": "Helps public-service workers buy in revitalization areas.",
    "funFacts": "The buyer must live in the home for 36 months; the discount is secured by a silent second that's forgiven over time."
  },
  {
    "category": "Government: FHA",
    "program": "HUD Section 184 (Native American)",
    "typicalMinimumDown": "2.25%",
    "description": "A HUD-guaranteed loan for Native American and Alaska Native borrowers.",
    "intendedFor": "Homeownership on and off tribal land with low down payments.",
    "funFacts": "Can be used on tribal trust land, where regular loans often can't."
  },
  {
    "category": "Government: VA",
    "program": "VA purchase loan",
    "typicalMinimumDown": "0%",
    "description": "A loan guaranteed by the Department of Veterans Affairs for eligible veterans, service members and some surviving spouses.",
    "intendedFor": "No down payment and no monthly mortgage insurance.",
    "funFacts": "Created by the 1944 GI Bill; veterans with full entitlement have no VA loan limit."
  },
  {
    "category": "Government: VA",
    "program": "VA IRRRL (streamline)",
    "typicalMinimumDown": "N/A (refi)",
    "description": "A VA-to-VA refinance to lower the rate, with little paperwork.",
    "intendedFor": "Easy rate drop for VA owners.",
    "funFacts": "Often called the \"interest rate reduction refinance loan\" or simply the \"VA streamline.\""
  },
  {
    "category": "Government: VA",
    "program": "VA cash-out refinance",
    "typicalMinimumDown": "N/A (refi)",
    "description": "A VA refinance that can pull out equity or move a non-VA loan into VA.",
    "intendedFor": "Dropping FHA mortgage insurance or tapping equity.",
    "funFacts": "Eligible veterans can refinance up to 100% of the value in some cases."
  },
  {
    "category": "Government: VA",
    "program": "VA Energy Efficient Mortgage",
    "typicalMinimumDown": "0%",
    "description": "Adds energy-saving upgrades to a VA loan.",
    "intendedFor": "Solar, insulation, efficient HVAC.",
    "funFacts": "The upgrades can be financed on top of the purchase price."
  },
  {
    "category": "Government: VA",
    "program": "VA Native American Direct Loan (NADL)",
    "typicalMinimumDown": "0%",
    "description": "A VA loan made directly by the VA for Native American veterans buying on federal trust land.",
    "intendedFor": "Homeownership on tribal land.",
    "funFacts": "The VA itself is the lender, which is rare."
  },
  {
    "category": "Government: VA",
    "program": "VA construction loan",
    "typicalMinimumDown": "0%",
    "description": "A VA loan that funds building a new home, often as a one-time close.",
    "intendedFor": "Veterans building from the ground up.",
    "funFacts": "Fewer lenders offer it, so it takes some shopping."
  },
  {
    "category": "Government: USDA",
    "program": "USDA Guaranteed (Section 502)",
    "typicalMinimumDown": "0%",
    "description": "A USDA-backed loan for eligible rural and some suburban areas, with income limits.",
    "intendedFor": "No down payment for moderate-income buyers outside big cities.",
    "funFacts": "Many suburbs qualify; check the USDA property map before ruling it out."
  },
  {
    "category": "Government: USDA",
    "program": "USDA Direct (Section 502 Direct)",
    "typicalMinimumDown": "0%",
    "description": "A loan made directly by USDA to low and very-low income buyers.",
    "intendedFor": "Buyers who can't get a regular loan.",
    "funFacts": "Payment assistance can bring the effective interest rate as low as 1%."
  },
  {
    "category": "Government: USDA",
    "program": "USDA streamline-assist refinance",
    "typicalMinimumDown": "N/A (refi)",
    "description": "A simple USDA-to-USDA refinance with no appraisal or new credit review.",
    "intendedFor": "Lowering payments for current USDA owners.",
    "funFacts": "Requires a payment drop of at least $50 a month."
  },
  {
    "category": "Government: USDA",
    "program": "USDA Section 504 repair loans and grants",
    "typicalMinimumDown": "N/A",
    "description": "Loans and grants for very-low income homeowners to repair or modernize their homes.",
    "intendedFor": "Fixing health and safety issues.",
    "funFacts": "Grants are available to homeowners 62 and older."
  },
  {
    "category": "Non-QM",
    "program": "Bank statement loan",
    "typicalMinimumDown": "10%-20%",
    "description": "Qualifies self-employed borrowers using 12-24 months of bank deposits instead of tax returns.",
    "intendedFor": "Business owners who write off lots of expenses.",
    "funFacts": "One of the most popular non-QM loans; real estate agents themselves often use it."
  },
  {
    "category": "Non-QM",
    "program": "1099 loan",
    "typicalMinimumDown": "10%-20%",
    "description": "Qualifies independent contractors using 1099 forms instead of tax returns.",
    "intendedFor": "Gig workers, contractors, commission earners.",
    "funFacts": "Simpler than bank statement loans when income is mostly 1099."
  },
  {
    "category": "Non-QM",
    "program": "P&L-only loan",
    "typicalMinimumDown": "15%-20%",
    "description": "Qualifies a business owner using a profit and loss statement, often prepared by a CPA.",
    "intendedFor": "Self-employed with strong businesses but messy tax returns.",
    "funFacts": "Some versions let the borrower prepare the P&L themselves."
  },
  {
    "category": "Non-QM",
    "program": "Asset depletion / asset utilization",
    "typicalMinimumDown": "20%-30%",
    "description": "Qualifies a borrower by turning their savings and investments into monthly income on paper.",
    "intendedFor": "Retirees and wealthy buyers with low reported income.",
    "funFacts": "The assets don't have to be spent; they just have to exist."
  },
  {
    "category": "Non-QM",
    "program": "DSCR loan",
    "typicalMinimumDown": "20%-25%",
    "description": "An investor loan approved based on whether rent covers the payment (debt-service coverage ratio).",
    "intendedFor": "Rental investors who don't want to show personal income.",
    "funFacts": "Can often close in an LLC's name."
  },
  {
    "category": "Non-QM",
    "program": "Foreign national loan",
    "typicalMinimumDown": "25%-30%+",
    "description": "A loan for non-U.S. residents buying U.S. property.",
    "intendedFor": "International buyers and investors.",
    "funFacts": "Often no U.S. credit score is required."
  },
  {
    "category": "Non-QM",
    "program": "ITIN loan",
    "typicalMinimumDown": "10%-20%",
    "description": "A loan for borrowers who file taxes with an Individual Taxpayer Identification Number.",
    "intendedFor": "Hard-working buyers without a Social Security number.",
    "funFacts": "Expands the buyer pool in many communities."
  },
  {
    "category": "Non-QM",
    "program": "Recent credit event loan",
    "typicalMinimumDown": "10%-20%",
    "description": "A loan for borrowers with a recent bankruptcy, foreclosure or short sale.",
    "intendedFor": "Buyers who can't wait out agency waiting periods.",
    "funFacts": "Some allow a mortgage just one day out of bankruptcy, at a higher rate."
  },
  {
    "category": "Non-QM",
    "program": "Interest-only loan",
    "typicalMinimumDown": "20%+",
    "description": "A loan where early payments cover only interest.",
    "intendedFor": "High-income or investor buyers who want lower payments early.",
    "funFacts": "Common before 2008; now mostly in jumbo and non-QM lending with stricter rules."
  },
  {
    "category": "Non-QM",
    "program": "40-year mortgage",
    "typicalMinimumDown": "10%-20%",
    "description": "A mortgage paid over 40 years, sometimes with an interest-only period.",
    "intendedFor": "Lower payments for investors or buyers in high-cost areas.",
    "funFacts": "FHA uses 40-year terms for some loan modifications to help struggling borrowers."
  },
  {
    "category": "Specialty",
    "program": "Physician / doctor loan",
    "typicalMinimumDown": "0%-10%",
    "description": "A loan for doctors (and sometimes dentists, vets) with low down payments and no PMI.",
    "intendedFor": "Medical professionals with high student debt and high future income.",
    "funFacts": "Many allow closing based on a signed employment contract before the first paycheck."
  },
  {
    "category": "Specialty",
    "program": "Professional loan",
    "typicalMinimumDown": "0%-10%",
    "description": "Similar to doctor loans, for CPAs, attorneys, pharmacists and other professions.",
    "intendedFor": "High earners early in their careers.",
    "funFacts": "Offered mostly by banks and credit unions as portfolio loans."
  },
  {
    "category": "Specialty",
    "program": "Portfolio loan",
    "typicalMinimumDown": "Varies",
    "description": "A loan the lender keeps instead of selling, with its own rules.",
    "intendedFor": "Odd properties or borrowers that don't fit standard boxes.",
    "funFacts": "Credit unions and local banks are big portfolio lenders."
  },
  {
    "category": "Specialty",
    "program": "Hard money loan",
    "typicalMinimumDown": "20%-35%",
    "description": "A short-term loan based mainly on the property's value, from private lenders.",
    "intendedFor": "Fix-and-flip investors who need speed.",
    "funFacts": "Can close in days, but rates and fees are much higher."
  },
  {
    "category": "Specialty",
    "program": "Private money loan",
    "typicalMinimumDown": "Varies",
    "description": "A loan from an individual or private group instead of a bank.",
    "intendedFor": "Investors and unique deals.",
    "funFacts": "Terms are whatever the parties negotiate."
  },
  {
    "category": "Specialty",
    "program": "Seller financing (owner carry)",
    "typicalMinimumDown": "Negotiable",
    "description": "The seller acts as the bank and the buyer makes payments to them.",
    "intendedFor": "Buyers who can't get a bank loan, or sellers who want steady income.",
    "funFacts": "Often includes a balloon payment, so the buyer must refinance later."
  },
  {
    "category": "Specialty",
    "program": "Bridge loan",
    "typicalMinimumDown": "Varies",
    "description": "A short-term loan to buy the next home before selling the current one.",
    "intendedFor": "Making a non-contingent offer while still owning a home.",
    "funFacts": "Some programs let buyers use their current home's equity as the down payment."
  },
  {
    "category": "Specialty",
    "program": "Chattel loan",
    "typicalMinimumDown": "5%-10%",
    "description": "A loan for a manufactured home only, not the land under it.",
    "intendedFor": "Homes in parks or on leased land.",
    "funFacts": "Works more like a car loan, with higher rates and shorter terms."
  },
  {
    "category": "Specialty",
    "program": "Land / lot loan",
    "typicalMinimumDown": "20%-50%",
    "description": "A loan to buy vacant land.",
    "intendedFor": "Future building sites.",
    "funFacts": "Raw land is riskier to lenders, so down payments are much higher."
  },
  {
    "category": "Construction",
    "program": "Construction-to-permanent (one-time close)",
    "typicalMinimumDown": "3%-20% by loan type",
    "description": "One loan that funds the build, then turns into a regular mortgage.",
    "intendedFor": "Building a custom home.",
    "funFacts": "Available in conventional, FHA, VA and USDA versions."
  },
  {
    "category": "Construction",
    "program": "Construction-only loan",
    "typicalMinimumDown": "20%+",
    "description": "A short-term loan that only covers the build; the buyer refinances at the end.",
    "intendedFor": "Builders and buyers who want flexibility on the final loan.",
    "funFacts": "Means two closings and two sets of costs."
  },
  {
    "category": "Construction",
    "program": "Renovation loans (general)",
    "typicalMinimumDown": "3%-5%+",
    "description": "Any loan that combines purchase or refi with repair costs: 203(k), HomeStyle, CHOICERenovation, VA renovation.",
    "intendedFor": "Fixer-uppers and remodels.",
    "funFacts": "The value is based on what the home will be worth after the work."
  },
  {
    "category": "Equity & Seconds",
    "program": "HELOC",
    "typicalMinimumDown": "N/A",
    "description": "A credit line secured by home equity, usually with a variable rate.",
    "intendedFor": "Flexible borrowing for projects or as a down payment on the next home.",
    "funFacts": "Popular with owners who don't want to give up a low first-mortgage rate."
  },
  {
    "category": "Equity & Seconds",
    "program": "HELOAN (home equity loan)",
    "typicalMinimumDown": "N/A",
    "description": "A one-time lump sum against home equity, usually fixed rate.",
    "intendedFor": "Predictable payment for a big expense.",
    "funFacts": "Often called a \"closed-end second.\""
  },
  {
    "category": "Equity & Seconds",
    "program": "Piggyback loan (80/10/10)",
    "typicalMinimumDown": "10%",
    "description": "A first mortgage plus a second loan at closing to avoid PMI or a jumbo.",
    "intendedFor": "Lower payment without 20% down.",
    "funFacts": "Popular before 2008, and making a comeback in some markets."
  },
  {
    "category": "Equity & Seconds",
    "program": "Cash-out refinance",
    "typicalMinimumDown": "N/A (refi)",
    "description": "A new, larger loan that replaces the old one and pays out cash.",
    "intendedFor": "Debt payoff, renovations, investing.",
    "funFacts": "Usually limited to 80% of value on conventional loans."
  },
  {
    "category": "Equity & Seconds",
    "program": "Rate-and-term refinance",
    "typicalMinimumDown": "N/A (refi)",
    "description": "A new loan to change the rate or term with no cash out.",
    "intendedFor": "Lower payment or pay off faster.",
    "funFacts": "Switching from a 30-year to a 15-year can save a huge amount of interest."
  },
  {
    "category": "Reverse Mortgages",
    "program": "HECM (reverse mortgage)",
    "typicalMinimumDown": "N/A",
    "description": "An FHA-insured loan for homeowners 62+ that pays them from their equity, with no required monthly mortgage payment.",
    "intendedFor": "Retirees who want to tap equity and stay in their home.",
    "funFacts": "The loan is repaid when the home is sold or the borrower passes away or moves out."
  },
  {
    "category": "Reverse Mortgages",
    "program": "HECM for Purchase",
    "typicalMinimumDown": "About 45%-60% (age-based)",
    "description": "A reverse mortgage used to buy a new home.",
    "intendedFor": "Retirees downsizing or moving closer to family without a monthly payment.",
    "funFacts": "Lets older buyers buy more house than their cash alone would cover."
  },
  {
    "category": "Reverse Mortgages",
    "program": "Proprietary (jumbo) reverse",
    "typicalMinimumDown": "N/A",
    "description": "A private reverse mortgage for higher-value homes, above FHA limits.",
    "intendedFor": "Wealthier retirees.",
    "funFacts": "Some are available starting at age 55, depending on the lender and state."
  },
  {
    "category": "Assistance & Credits",
    "program": "Down payment assistance (DPA)",
    "typicalMinimumDown": "0%-3.5% from buyer",
    "description": "Grants or second loans that cover some or all of the down payment and closing costs.",
    "intendedFor": "Getting first-time and moderate-income buyers into a home.",
    "funFacts": "There are thousands of DPA programs nationwide, many by state housing agencies."
  },
  {
    "category": "Assistance & Credits",
    "program": "Forgivable / deferred second",
    "typicalMinimumDown": "N/A",
    "description": "DPA structured as a loan that's forgiven over time or only repaid when the home is sold or refinanced.",
    "intendedFor": "Help without an extra monthly payment.",
    "funFacts": "Selling or refinancing early can trigger repayment, so read the terms."
  },
  {
    "category": "Assistance & Credits",
    "program": "State housing finance agency (HFA) loans",
    "typicalMinimumDown": "0%-3%",
    "description": "First mortgages and DPA from a state housing agency, like Nevada Housing Division's Home Is Possible.",
    "intendedFor": "Affordable loans tied to income and price limits.",
    "funFacts": "Often paired with an FHA, VA, USDA or conventional first mortgage."
  },
  {
    "category": "Assistance & Credits",
    "program": "Mortgage Credit Certificate (MCC)",
    "typicalMinimumDown": "N/A",
    "description": "A federal tax credit for part of the mortgage interest paid each year, issued through state or local agencies.",
    "intendedFor": "Lower tax bill for first-time buyers, which can help them qualify.",
    "funFacts": "The credit is capped at $2,000 a year when the credit rate is above 20%."
  },
  {
    "category": "Assistance & Credits",
    "program": "Fannie Mae Community Seconds",
    "typicalMinimumDown": "N/A",
    "description": "A second loan from a government agency, nonprofit or employer paired with a Fannie Mae first mortgage.",
    "intendedFor": "Lets community programs layer help on conventional loans.",
    "funFacts": "Some employers offer these to help their workers buy homes."
  },
  {
    "category": "Commercial & Investor",
    "program": "Commercial real estate loan",
    "typicalMinimumDown": "20%-35%",
    "description": "A loan for office, retail, industrial or mixed-use property.",
    "intendedFor": "Business owners and commercial investors.",
    "funFacts": "Terms are usually shorter (5-10 years) with a balloon at the end."
  },
  {
    "category": "Commercial & Investor",
    "program": "SBA 504 loan",
    "typicalMinimumDown": "10%+",
    "description": "A Small Business Administration loan for owner-occupied commercial property or equipment.",
    "intendedFor": "Businesses buying their own building.",
    "funFacts": "Uses a bank loan plus a loan from a nonprofit lender, often with a long fixed rate."
  },
  {
    "category": "Commercial & Investor",
    "program": "SBA 7(a) loan",
    "typicalMinimumDown": "10%+",
    "description": "A flexible SBA loan that can include owner-occupied real estate.",
    "intendedFor": "Small businesses buying property or expanding.",
    "funFacts": "The SBA's most common loan program."
  },
  {
    "category": "Commercial & Investor",
    "program": "Multifamily (5+ units)",
    "typicalMinimumDown": "20%-25%+",
    "description": "A commercial loan for apartment buildings with five or more units.",
    "intendedFor": "Larger rental investors.",
    "funFacts": "Anything 5+ units is treated as commercial, not residential."
  },
  {
    "category": "Commercial & Investor",
    "program": "Blanket loan",
    "typicalMinimumDown": "20%-30%",
    "description": "One loan covering several properties.",
    "intendedFor": "Investors and builders with multiple properties.",
    "funFacts": "Often includes a release clause so one property can be sold without paying off the whole loan."
  },
  {
    "category": "Commercial & Investor",
    "program": "Fix-and-flip loan",
    "typicalMinimumDown": "10%-20%",
    "description": "A short-term investor loan covering purchase and renovation costs.",
    "intendedFor": "Flippers buying, fixing and reselling quickly.",
    "funFacts": "Many lenders fund repairs in stages called draws as work gets done."
  },
  {
    "category": "Term & Rate Types",
    "program": "30-year fixed",
    "typicalMinimumDown": "Varies by program",
    "description": "One rate and payment for 30 years.",
    "intendedFor": "Lowest steady payment; the most popular choice.",
    "funFacts": "The 30-year fixed is mostly an American invention; most countries don't offer it."
  },
  {
    "category": "Term & Rate Types",
    "program": "15- / 20- / 10-year fixed",
    "typicalMinimumDown": "Varies by program",
    "description": "Fixed-rate loans paid off faster.",
    "intendedFor": "Saving interest and building equity quickly.",
    "funFacts": "A 15-year usually has a lower rate than a 30-year."
  },
  {
    "category": "Term & Rate Types",
    "program": "Adjustable-rate mortgage (5/6, 7/6, 10/6 ARM)",
    "typicalMinimumDown": "Varies by program",
    "description": "Fixed for 5, 7 or 10 years, then adjusts every 6 months based on an index.",
    "intendedFor": "Buyers who plan to move or refinance before the fixed period ends.",
    "funFacts": "Most new ARMs now follow SOFR, which replaced LIBOR."
  },
  {
    "category": "Term & Rate Types",
    "program": "Assumable loan (FHA, VA, USDA)",
    "typicalMinimumDown": "Equity gap in cash",
    "description": "Taking over a seller's existing government loan and rate.",
    "intendedFor": "Getting a below-market rate on a resale.",
    "funFacts": "The buyer must cover the seller's equity, often with cash or a second loan."
  }
];
