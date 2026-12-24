/* Wrinkle, the Sixfold mascot, plus the small solid icons. Moods: happy, cheer, think, sleepy. */
(() => {
  const EYES = {
    happy: '<g fill="#fff"><circle cx="46" cy="55" r="9"/><circle cx="74" cy="55" r="9"/></g><g fill="#2b0f1c"><circle cx="48" cy="56" r="5"/><circle cx="72" cy="56" r="5"/></g><g fill="#fff"><circle cx="50" cy="54" r="1.8"/><circle cx="74" cy="54" r="1.8"/></g>',
    cheer: '<path d="M37 57q9-13 18 0M65 57q9-13 18 0"/>',
    think: '<g fill="#fff"><circle cx="46" cy="55" r="9"/><circle cx="74" cy="55" r="9"/></g><g fill="#2b0f1c"><circle cx="49" cy="51" r="5"/><circle cx="77" cy="51" r="5"/></g>',
    sleepy: '<path d="M38 56q8 6 16 0M66 56q8 6 16 0"/>',
  };
  const MOUTH = { happy: '<path d="M52 69q8 8 16 0"/>', cheer: '<path d="M50 67h20q-2 14-10 14t-10-14z" fill="#96103c"/>', think: '<path d="M55 71h10"/>', sleepy: '<circle cx="60" cy="71" r="3.5" fill="#96103c"/>' };
  const ARMS = { happy: 'M20 66q-12 4-12 14M100 66q12 4 12 14', cheer: 'M20 60Q8 50 8 34M100 60q12-10 12-26', think: 'M20 66q-12 4-12 14M100 68q6 12-14 12', sleepy: 'M20 68q-8 6-6 16M100 68q8 6 6 16' };
  const WEAR = {
    glasses: '<g stroke="#1f35d4" stroke-width="3.5"><circle cx="45" cy="55" r="13.5"/><circle cx="75" cy="55" r="13.5"/><path d="M58 52q2-2 4 0M31 52l-7-3M89 52l7-3"/></g>',
    scarf: '<path fill="#1f35d4" d="M31 80q29 14 58 0l2 10q-31 14-62 0z"/><path fill="#1f35d4" d="M76 90l10-3 5 20-11 3z"/>',
    cap: '<path fill="#1f35d4" d="M28 30Q42 2 74 6q22 4 27 32-10-10-21-9z"/><path fill="#fff" d="M25 33q28-16 58-3l-2 8q-26-11-53 3z"/><circle fill="#fff" cx="101" cy="40" r="6"/>',
    party: '<path fill="#ffc23d" d="M44 24 60-8l16 32q-16 8-32 0z"/><path d="M50 13q9 5 19 1"/><circle fill="#1f35d4" cx="60" cy="-8" r="5"/>',
  };
  /* Wears what the player chose, and a nightcap in the evening. */
  const mascot = (mood = 'happy', cls = '', wear = Brain.night() ? 'cap' : Brain.store.settings.wear) => `<svg class="mascot ${mood} ${cls}" viewBox="0 0 120 124" aria-hidden="true"><ellipse cx="60" cy="118" rx="32" ry="5" fill="#2b0f1c" opacity=".18"/>
    <g fill="none" stroke="#2b0f1c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path class="limb" d="M48 88v24h-7M72 88v24h7"/><path class="limb" d="${ARMS[mood]}"/>
    <path fill="#ff7f8f" d="M60 20C50 8 30 12 28 27C13 29 9 46 18 57C9 69 20 86 34 84C42 95 54 93 60 87C66 93 78 95 86 84C100 86 111 69 102 57C111 46 107 29 92 27C90 12 70 8 60 20Z"/>
    <path d="M60 20v13M40 23q-2 9 7 10M80 23q2 9-7 10M24 40q8-3 12 3M96 40q-8-3-12 3M23 72q7 2 10-4M97 72q-7 2-10-4" stroke="#b3294f" stroke-width="3.5"/>${EYES[mood]}${MOUTH[mood]}${WEAR[wear] || ''}</g>
    <g fill="#ff4f6d" opacity=".55"><ellipse cx="35" cy="68" rx="5" ry="3.5"/><ellipse cx="85" cy="68" rx="5" ry="3.5"/></g></svg>`;
  const P = {
    tabpath: '<path d="M7 22c0-5 10-5 10-10S7 8 7 3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="7" cy="3" r="3"/><circle cx="7" cy="21" r="3"/>',
    tabgrid: '<rect x="2" y="2" width="9" height="9" rx="2.5"/><rect x="13" y="2" width="9" height="9" rx="2.5"/><rect x="2" y="13" width="9" height="9" rx="2.5"/><rect x="13" y="13" width="9" height="9" rx="2.5"/>',
    tabbars: '<path d="M3 13h4v9H3zM10 8h4v14h-4zM17 2h4v20h-4z"/>',
    tabdials: '<path d="M2 7h11M19 7h3M2 17h3M11 17h11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="7" r="3.5"/><circle cx="8" cy="17" r="3.5"/>',
    wind: '<path d="M2 9h12a3.5 3.500 0 1 0-3.500-3.500M2 14h17a3.500 3.500 0 1 1-3.500 3.500M2 19h8" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
    eye: '<path d="M1 12Q12-2 23 12 12 26 1 12z"/><circle cx="12" cy="12" r="4" fill="var(--bg)"/>',
    moon: '<path d="M20 15A9 9 0 0 1 9 3a9.500 9.500 0 1 0 11 12z"/>',
    flame: '<path d="M12 1c1 5 7 7 7 14a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 2 2 2 1-3 0-6 2-9z"/>',
    gem: '<path d="M6 3h12l5 7-11 12L1 10z"/><path d="M6 3l6 7 6-7M1 10h22" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>',
    bolt: '<path d="M14 1 4 14h7l-2 9 11-14h-7z"/>',
    ice: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
    star: '<path d="m12 1.500 3.300 6.900 7.500 1-5.500 5.200 1.400 7.500L12 18.500l-6.700 3.600 1.400-7.500L1.200 9.400l7.500-1z"/>',
    tick: '<path d="m4 13 5.500 5.500L20 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
    lock: '<path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10" width="16" height="12" rx="3"/>',
    chest: '<path d="M2 11c0-5 3-7 6-7h8c3 0 6 2 6 7z"/><path d="M2 13h7v3h6v-3h7v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/><rect x="10.500" y="10" width="3" height="5" rx="1"/>',
    cup: '<path d="M6 2h12v2h4c0 5-2 8-5 8-1 2-2 3-4 3v3h4v4H7v-4h4v-3c-2 0-3-1-4-3-3 0-5-3-5-8h4z"/>',
  };
  Brain.mascot = mascot;
  Brain.sym = (n, cls = '') => `<svg class="sym ${n} ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
})();
