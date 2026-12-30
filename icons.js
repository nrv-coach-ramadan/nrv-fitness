/* ==========================================================================
   NRV — the icon set (one file, one house style)
   24px grid · 1.75 stroke · round caps + joins · duotone (soft fill + outline)
   Objects that carry meaning (dumbbell, plate, scale, water, medal, calendar)
   are drawn as filled silhouettes: `solid:1`.
   Usage:  nrvIcon('dumbbell', 18)            -> inline <svg>
           nrvIcon('home', 22, 'tab')         -> extra class
   ========================================================================== */
(function () {
  var P = {
    /* ---------- the five tabs ---------- */
    home: {
      s: '<path d="M3.6 10.4 12 3.6l8.4 6.8"/><path d="M5.9 9.2v11h12.2v-11"/><path d="M10 20.2v-5.4h4v5.4"/>',
      f: '<path d="M3.6 10.4 12 3.6l8.4 6.8v9.8H3.6z"/>'
    },
    utensils: {
      s: '<path d="M6.1 3.2v4.9a2.5 2.5 0 0 0 2.5 2.5h.4a2.5 2.5 0 0 0 2.5-2.5V3.2"/><path d="M8.8 10.6v10.2"/><path d="M16.6 3.2c1.5 2.2 2.2 4.2 2.2 5.9 0 1.9-1.1 3-3 3h-.7"/><path d="M15.1 12.1v8.7"/>',
      f: '<path d="M5.3 3.2h1.4v4.6a1.1 1.1 0 0 0 2.2 0V3.2h1.4v4.9a2.5 2.5 0 0 1-2.5 2.5h-.4a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M8 10.6h1.6v10.2H8z"/><path d="M16.6 3.2c1.5 2.2 2.2 4.2 2.2 5.9 0 1.9-1.1 3-3 3h-.7V3.2z"/><path d="M15.1 12.1h1.5v8.7h-1.5z"/>',
      solid: 1
    },
    dumbbell: {
      s: '<rect x="2.7" y="8.7" width="2.6" height="6.6" rx="1.3"/><rect x="6.1" y="6.3" width="2.9" height="11.4" rx="1.45"/><rect x="15" y="6.3" width="2.9" height="11.4" rx="1.45"/><rect x="18.7" y="8.7" width="2.6" height="6.6" rx="1.3"/><rect x="8.9" y="11" width="6.2" height="2" rx="1"/>',
      f: '<rect x="2.7" y="8.7" width="2.6" height="6.6" rx="1.3"/><rect x="6.1" y="6.3" width="2.9" height="11.4" rx="1.45"/><rect x="15" y="6.3" width="2.9" height="11.4" rx="1.45"/><rect x="18.7" y="8.7" width="2.6" height="6.6" rx="1.3"/><rect x="8.9" y="11" width="6.2" height="2" rx="1"/>',
      solid: 1
    },
    chart: {
      s: '<path d="M4 19.6V12.6M9.3 19.6V8.4M14.7 19.6v-5.2M20 19.6V5"/>',
      f: '<rect x="2.9" y="12" width="2.4" height="7.6" rx="1.1"/><rect x="8.2" y="7.6" width="2.4" height="12" rx="1.1"/><rect x="13.6" y="10.2" width="2.4" height="9.4" rx="1.1"/><rect x="18.9" y="4.2" width="2.4" height="15.4" rx="1.1"/>'
    },
    user: {
      s: '<circle cx="12" cy="8.4" r="3.7"/><path d="M4.9 20.2c1.3-3.7 4-5.6 7.1-5.6s5.8 1.9 7.1 5.6"/>',
      f: '<circle cx="12" cy="8.4" r="3.7"/><path d="M4.9 20.2c1.3-3.7 4-5.6 7.1-5.6s5.8 1.9 7.1 5.6z"/>'
    },

    /* ---------- meaning-carrying objects: filled silhouettes ---------- */
    plate: {
      s: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/>',
      f: '<circle cx="12" cy="12" r="8.4"/>',
      solid: 1
    },
    scale: {
      s: '<rect x="3.4" y="5" width="17.2" height="14" rx="3.2"/><path d="M8 12.4a4.5 4.5 0 0 1 8 0"/><path d="M12 12.4v3.2"/>',
      f: '<rect x="3.4" y="5" width="17.2" height="14" rx="3.2"/>',
      solid: 1
    },
    droplet: {
      s: '<path d="M12 3.4c3.2 3.6 5.6 6.6 5.6 9.5a5.6 5.6 0 0 1-11.2 0c0-2.9 2.4-5.9 5.6-9.5z"/>',
      f: '<path d="M12 3.4c3.2 3.6 5.6 6.6 5.6 9.5a5.6 5.6 0 0 1-11.2 0c0-2.9 2.4-5.9 5.6-9.5z"/>',
      solid: 1
    },
    award: {
      s: '<circle cx="12" cy="14.4" r="4.9"/><path d="M8.6 9.9 6.8 3.4h10.4l-1.8 6.5"/><path d="M12 12.1l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z"/>',
      f: '<circle cx="12" cy="14.4" r="4.9"/>',
      solid: 1
    },
    calendar: {
      s: '<rect x="3.4" y="5.6" width="17.2" height="15" rx="3.2"/><path d="M8 3.4v3.8M16 3.4v3.8M3.4 10.2h17.2"/>',
      f: '<rect x="3.4" y="5.6" width="17.2" height="15" rx="3.2"/>',
      solid: 1
    },

    /* ---------- objects ---------- */
    bell: {
      s: '<path d="M6.4 9.7a5.6 5.6 0 0 1 11.2 0c0 3.5 1.3 4.9 1.3 4.9H5.1s1.3-1.4 1.3-4.9z"/><path d="M10.2 18.3a1.9 1.9 0 0 0 3.6 0"/>',
      f: '<path d="M6.4 9.7a5.6 5.6 0 0 1 11.2 0c0 3.5 1.3 4.9 1.3 4.9H5.1s1.3-1.4 1.3-4.9z"/>'
    },
    camera: {
      s: '<path d="M3.8 8.8h3.3l1.7-2.3h6.4l1.7 2.3h3.3v10.2H3.8z"/><circle cx="12" cy="13.5" r="3.4"/>',
      f: '<rect x="3.8" y="8.8" width="16.4" height="10.2" rx="2.4"/>'
    },
    search: {
      s: '<circle cx="10.6" cy="10.6" r="6.1"/><path d="M15.2 15.2 20 20"/>',
      f: '<circle cx="10.6" cy="10.6" r="6.1"/>'
    },
    clock: {
      s: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l3.1 1.9"/>',
      f: '<circle cx="12" cy="12" r="8.2"/>'
    },
    chev: { s: '<path d="M14.6 6.2 8.8 12l5.8 5.8"/>' },
    mic: {
      s: '<rect x="9.1" y="3.1" width="5.8" height="10.2" rx="2.9"/><path d="M5.7 11.4a6.3 6.3 0 0 0 12.6 0"/><path d="M12 17.7v2.7M9.2 20.4h5.6"/>',
      f: '<rect x="9.1" y="3.1" width="5.8" height="10.2" rx="2.9"/>'
    },
    sun: {
      s: '<circle cx="12" cy="12" r="4"/><path d="M12 2.7v2.2M12 19.1v2.2M2.7 12h2.2M19.1 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
      f: '<circle cx="12" cy="12" r="4"/>'
    },
    book_open: {
      s: '<path d="M3.6 6.6a2 2 0 0 1 2-2h5.1v15.2H5.6a2 2 0 0 0-2 2z"/><path d="M20.4 6.6a2 2 0 0 0-2-2h-5.1v15.2h5.1a2 2 0 0 1 2 2z"/>',
      f: '<path d="M3.6 6.6a2 2 0 0 1 2-2h12.8a2 2 0 0 1 2 2v13.6h-5.4a2 2 0 0 0-1.4.6 2 2 0 0 0-1.4-.6H3.6z"/>'
    },
    target: {
      s: '<circle cx="12" cy="12" r="8.3"/><circle cx="12" cy="12" r="4.3"/><circle cx="12" cy="12" r="1.15" style="fill:currentColor;stroke:none"/>',
      f: '<circle cx="12" cy="12" r="8.3"/>'
    },
    crown: {
      s: '<path d="M4 8.6l3.3 2.9L12 5.6l4.7 5.9L20 8.6l-1.6 10H5.6z"/>',
      f: '<path d="M4 8.6l3.3 2.9L12 5.6l4.7 5.9L20 8.6l-1.6 10H5.6z"/>',
      solid: 1
    },
    trophy: {
      s: '<path d="M7.7 4.2h8.6v3.3a4.3 4.3 0 0 1-8.6 0z"/><path d="M7.7 5.5H5.2a2.3 2.3 0 0 0 2.3 4.3M16.3 5.5h2.5a2.3 2.3 0 0 1-2.3 4.3"/><path d="M12 11.8v4.4M8.5 20.2h7l-.8-3.4H9.3z"/>',
      f: '<path d="M7.7 4.2h8.6v3.3a4.3 4.3 0 0 1-8.6 0z"/><path d="M9.3 16.8h5.4l.8 3.4h-7z"/>'
    },
    check: { s: '<path d="M4.7 12.6 9.4 17.3 19.3 7.4"/>' },
    checkcircle: {
      s: '<circle cx="12" cy="12" r="8.3"/><path d="M8.1 12.3l2.8 2.8 5.3-5.6"/>',
      f: '<circle cx="12" cy="12" r="8.3"/>'
    },
    x: { s: '<path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"/>' },
    sparkles: {
      s: '<path d="M13.2 4 14.8 8.6 19.4 10.2 14.8 11.8 13.2 16.4 11.6 11.8 7 10.2 11.6 8.6z"/><path d="M6.2 16.2 6.9 18.2 8.9 18.9 6.9 19.6 6.2 21.6 5.5 19.6 3.5 18.9 5.5 18.2z"/>',
      f: '<path d="M13.2 4 14.8 8.6 19.4 10.2 14.8 11.8 13.2 16.4 11.6 11.8 7 10.2 11.6 8.6z"/>'
    },
    ruler: {
      s: '<rect x="2.6" y="8.4" width="18.8" height="7.2" rx="2.2"/><path d="M7 8.4v2.7M11 8.4v3.7M15 8.4v2.7M19 8.4v3.7"/>',
      f: '<rect x="2.6" y="8.4" width="18.8" height="7.2" rx="2.2"/>'
    },
    receipt: {
      s: '<path d="M6.3 3.5h11.4v17l-2.85-1.6L12 20.5l-2.85-1.6L6.3 20.5z"/><path d="M9.2 8h5.6M9.2 11.6h5.6"/>',
      f: '<path d="M6.3 3.5h11.4v17l-2.85-1.6L12 20.5l-2.85-1.6L6.3 20.5z"/>'
    },
    flame: {
      s: '<path d="M12 3.3c3.4 3.2 5.6 6 5.6 9.2a5.6 5.6 0 0 1-11.2 0c0-1.8.8-3.4 2-4.8.4 1.6 1 2.6 2 3 .6-2.6 1-4.6 1.6-7.4z"/>',
      f: '<path d="M12 3.3c3.4 3.2 5.6 6 5.6 9.2a5.6 5.6 0 0 1-11.2 0c0-1.8.8-3.4 2-4.8.4 1.6 1 2.6 2 3 .6-2.6 1-4.6 1.6-7.4z"/>'
    },
    alert: {
      s: '<path d="M12 4.1 20.5 19.1H3.5z"/><path d="M12 9.5v4.3"/><circle cx="12" cy="16.6" r="1.05" style="fill:currentColor;stroke:none"/>',
      f: '<path d="M12 4.1 20.5 19.1H3.5z"/>'
    },
    lock: {
      s: '<rect x="4.9" y="10.4" width="14.2" height="10.2" rx="3"/><path d="M8.3 10.4V8a3.7 3.7 0 0 1 7.4 0v2.4"/>',
      f: '<rect x="4.9" y="10.4" width="14.2" height="10.2" rx="3"/>'
    },
    shield: {
      s: '<path d="M12 3.5l7.2 2.7v6c0 4-3 7-7.2 8.3-4.2-1.3-7.2-4.3-7.2-8.3v-6z"/>',
      f: '<path d="M12 3.5l7.2 2.7v6c0 4-3 7-7.2 8.3-4.2-1.3-7.2-4.3-7.2-8.3v-6z"/>'
    },
    plus: { s: '<path d="M12 5.6v12.8M5.6 12h12.8"/>' },
    play: { s: '<path d="M8.4 5.6 18 12l-9.6 6.4z"/>', f: '<path d="M8.4 5.6 18 12l-9.6 6.4z"/>' },
    refresh: { s: '<path d="M19.2 12a7.2 7.2 0 1 1-2.1-5.1"/><path d="M19.6 4.7v4.2h-4.2"/>' },
    star: {
      s: '<path d="M12 3.7l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.9l5.9-.8z"/>',
      f: '<path d="M12 3.7l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.9l5.9-.8z"/>'
    },
    card: {
      s: '<rect x="2.9" y="5.9" width="18.2" height="12.4" rx="3"/><path d="M2.9 10.4h18.2"/>',
      f: '<rect x="2.9" y="5.9" width="18.2" height="12.4" rx="3"/>'
    },
    smartphone: {
      s: '<rect x="6.9" y="2.9" width="10.2" height="18.2" rx="2.7"/><path d="M10.5 17.9h3"/>',
      f: '<rect x="6.9" y="2.9" width="10.2" height="18.2" rx="2.7"/>'
    },
    activity: { s: '<path d="M3.3 12.6h3.2l2-5.3 3.7 9.4 2.2-4.1h6.3"/>' },
    clipboard: {
      s: '<rect x="4.9" y="4.9" width="14.2" height="15.8" rx="3"/><path d="M9 4.9V3.7h6v1.2"/><path d="M9 11h6M9 15h4"/>',
      f: '<rect x="4.9" y="4.9" width="14.2" height="15.8" rx="3"/>'
    },
    folder: {
      s: '<path d="M3.5 7.4a2.4 2.4 0 0 1 2.4-2.4h3.6l1.8 2.4h5.8a2.4 2.4 0 0 1 2.4 2.4v8.4a2.4 2.4 0 0 1-2.4 2.4H5.9a2.4 2.4 0 0 1-2.4-2.4z"/>',
      f: '<path d="M3.5 7.4a2.4 2.4 0 0 1 2.4-2.4h3.6l1.8 2.4h5.8a2.4 2.4 0 0 1 2.4 2.4v8.4a2.4 2.4 0 0 1-2.4 2.4H5.9a2.4 2.4 0 0 1-2.4-2.4z"/>'
    },
    image: {
      s: '<rect x="3.5" y="4.9" width="17" height="14.2" rx="3"/><circle cx="8.6" cy="10" r="1.5"/><path d="M4.2 17.2l4.7-4.3 3.2 2.9 3-2.6 4.6 4"/>',
      f: '<rect x="3.5" y="4.9" width="17" height="14.2" rx="3"/>'
    },
    flag: { s: '<path d="M5.9 21V3.5"/><path d="M5.9 4.5h8.5l-1.2 3.5h5.5l-1.9 3.6 1.9 3.6H5.9"/>' },
    message: {
      s: '<path d="M3.9 6.7A2.7 2.7 0 0 1 6.6 4h10.8A2.7 2.7 0 0 1 20.1 6.7v7.1a2.7 2.7 0 0 1-2.7 2.7H10l-4.3 3.4v-3.4H6.6a2.7 2.7 0 0 1-2.7-2.7z"/>',
      f: '<path d="M3.9 6.7A2.7 2.7 0 0 1 6.6 4h10.8A2.7 2.7 0 0 1 20.1 6.7v7.1a2.7 2.7 0 0 1-2.7 2.7H10l-4.3 3.4v-3.4H6.6a2.7 2.7 0 0 1-2.7-2.7z"/>'
    },
    globe: {
      s: '<circle cx="12" cy="12" r="8.3"/><path d="M3.7 12h16.6"/><path d="M12 3.7c2.4 2.4 3.6 5.2 3.6 8.3S14.4 18 12 20.3C9.6 17.9 8.4 15.1 8.4 12S9.6 6.1 12 3.7z"/>'
    },
    zap: {
      s: '<path d="M13.4 3.5 6.3 13.4h4.7l-1 7.1 7-9.9h-4.6z"/>',
      f: '<path d="M13.4 3.5 6.3 13.4h4.7l-1 7.1 7-9.9h-4.6z"/>'
    },
    trending: { s: '<path d="M3.9 16.6 9.4 11l3.4 3.4 6.8-6.9"/><path d="M15.1 7.5h5v5"/>' },
    sprout: {
      s: '<path d="M12 20.5v-7.3"/><path d="M12 13.2c0-3-2.2-5.2-5.2-5.2H5.3c0 3 2.2 5.2 5.2 5.2z"/><path d="M12 11.2c0-3 2.2-5.2 5.2-5.2h1.5c0 3-2.2 5.2-5.2 5.2z"/>',
      f: '<path d="M12 13.2c0-3-2.2-5.2-5.2-5.2H5.3c0 3 2.2 5.2 5.2 5.2z"/>'
    },
    repeat: {
      s: '<path d="M6.4 8.4h9.3a3.4 3.4 0 0 1 0 6.8H8"/><path d="M9.2 5.6 6.4 8.4l2.8 2.8"/><path d="M14.8 18.4l2.8-2.8-2.8-2.8"/>'
    },
    pencil: {
      s: '<path d="M4.4 19.6l1-4.2L16.2 4.6l3.2 3.2L8.6 18.6z"/><path d="M14.4 6.4l3.2 3.2"/>',
      f: '<path d="M4.4 19.6l1-4.2L16.2 4.6l3.2 3.2L8.6 18.6z"/>'
    },
    watch: {
      s: '<circle cx="12" cy="12" r="5.6"/><path d="M9.6 6.6 9.2 3.4h5.6l-.4 3.2M9.6 17.4l-.4 3.2h5.6l-.4-3.2"/><path d="M12 9.8V12l1.8 1.2"/>',
      f: '<circle cx="12" cy="12" r="5.6"/>'
    },
    lungs: {
      s: '<path d="M12 4.4v9.3"/><path d="M12 8.2c-1.2 0-2 .8-2.4 2L8 15.4a2.6 2.6 0 0 0 2.4 3.4h1.6z"/><path d="M12 8.2c1.2 0 2 .8 2.4 2L16 15.4a2.6 2.6 0 0 1-2.4 3.4h-1.6z"/>'
    },
    users: {
      s: '<circle cx="9.2" cy="8.6" r="3.3"/><path d="M3.3 19.5c1.1-3.2 3.4-4.9 5.9-4.9s4.8 1.7 5.9 4.9"/><path d="M15.7 5.9a3 3 0 0 1 0 5.6"/><path d="M17.4 14.9c2 .6 3.3 2.2 4 4.6"/>',
      f: '<circle cx="9.2" cy="8.6" r="3.3"/>'
    },
    user_plus: {
      s: '<circle cx="9.6" cy="8.4" r="3.4"/><path d="M3.4 19.6c1.2-3.3 3.6-5 6.2-5 1.5 0 2.9.6 4 1.8"/><path d="M18 13.4v5.4M15.3 16.1h5.4"/>'
    },
    trash: {
      s: '<path d="M4.6 7.2h14.8"/><path d="M9.4 7.2V5.4a1.6 1.6 0 0 1 1.6-1.6h2a1.6 1.6 0 0 1 1.6 1.6v1.8"/><path d="M6.6 7.2l.8 11.2a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l.8-11.2"/><path d="M10.4 10.6v6M13.6 10.6v6"/>'
    },
    download: {
      s: '<path d="M12 3.6v10.2"/><path d="M8.2 10.2 12 14l3.8-3.8"/><path d="M4.6 16.4v2.2a1.8 1.8 0 0 0 1.8 1.8h11.2a1.8 1.8 0 0 0 1.8-1.8v-2.2"/>'
    },
    upload: {
      s: '<path d="M12 20.4V10.2"/><path d="M8.2 13.8 12 10l3.8 3.8"/><path d="M4.6 7.6V5.4a1.8 1.8 0 0 1 1.8-1.8h11.2a1.8 1.8 0 0 1 1.8 1.8v2.2"/>'
    },
    filter: {
      s: '<path d="M3.8 6.4h16.4l-6.2 7.4v6.2l-4-2.2v-4z"/>',
      f: '<path d="M3.8 6.4h16.4l-6.2 7.4v6.2l-4-2.2v-4z"/>'
    },
    sort: {
      s: '<path d="M6.4 4.8v14.4"/><path d="M3.6 8 6.4 4.8 9.2 8"/><path d="M12.4 7.2h8M12.4 12h6M12.4 16.8h4"/>'
    },
    chev_down: {
      s: '<path d="M6.2 9.4 12 15.2l5.8-5.8"/>'
    },
    chev_up: {
      s: '<path d="M6.2 14.6 12 8.8l5.8 5.8"/>'
    },
    arrow_start: {
      s: '<path d="M19 12H5.4"/><path d="M10.2 6.6 4.8 12l5.4 5.4"/>'
    },
    arrow_end: {
      s: '<path d="M5 12h13.6"/><path d="M13.8 6.6 19.2 12l-5.4 5.4"/>'
    },
    more: {
      s: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>'
    },
    settings: {
      s: '<circle cx="12" cy="12" r="3.1"/><path d="M12 3.4v2.2M12 18.4v2.2M4.6 12H2.4M21.6 12h-2.2M6.8 6.8 5.2 5.2M18.8 18.8l-1.6-1.6M17.2 6.8l1.6-1.6M5.2 18.8l1.6-1.6"/>'
    },
    logout: {
      s: '<path d="M14.4 4.6H6.8a2 2 0 0 0-2 2v10.8a2 2 0 0 0 2 2h7.6"/><path d="M15.4 8.4 19 12l-3.6 3.6"/><path d="M10.6 12H19"/>'
    },
    key: {
      s: '<circle cx="8.2" cy="15.8" r="3.4"/><path d="M10.7 13.3 19.4 4.6"/><path d="M16.6 7.4l2.2 2.2M14.4 9.6l2.2 2.2"/>'
    },
    mail: {
      s: '<rect x="3.2" y="5.6" width="17.6" height="12.8" rx="2.2"/><path d="m4.4 7.4 7.6 5.4 7.6-5.4"/>',
      f: '<rect x="3.2" y="5.6" width="17.6" height="12.8" rx="2.2"/>'
    },
    phone: {
      s: '<path d="M8.4 4.2 6.2 6.4c-1 1-1.2 2.5-.5 3.9a20 20 0 0 0 8 8c1.4.7 2.9.5 3.9-.5l2.2-2.2-4.2-2.4-1.8 1.8a15.6 15.6 0 0 1-4.4-4.4l1.8-1.8z"/>'
    },
    share: {
      s: '<circle cx="17.4" cy="6.2" r="2.6"/><circle cx="6.6" cy="12" r="2.6"/><circle cx="17.4" cy="17.8" r="2.6"/><path d="M9 10.8 15 7.4M9 13.2l6 3.4"/>'
    },
    copy: {
      s: '<rect x="8.4" y="8.4" width="11.2" height="11.2" rx="2.2"/><path d="M15.6 5.4a2 2 0 0 0-2-2H6.6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2"/>'
    },
    link: {
      s: '<path d="M10.2 13.8a4 4 0 0 0 5.6 0l2.6-2.6a4 4 0 0 0-5.6-5.6L11.4 7"/><path d="M13.8 10.2a4 4 0 0 0-5.6 0L5.6 12.8a4 4 0 0 0 5.6 5.6l1.4-1.4"/>'
    },
    eye: {
      s: '<path d="M2.8 12S6.2 6 12 6s9.2 6 9.2 6-3.4 6-9.2 6-9.2-6-9.2-6z"/><circle cx="12" cy="12" r="2.8"/>'
    },
    info: {
      s: '<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5.2"/><circle cx="12" cy="8.2" r=".9" fill="currentColor" stroke="none"/>'
    },
    help: {
      s: '<circle cx="12" cy="12" r="8.4"/><path d="M9.6 9.6a2.5 2.5 0 0 1 4.9.6c0 1.7-2.5 2-2.5 3.6"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>'
    },
    minus: {
      s: '<path d="M5.4 12h13.2"/>'
    },
    xcircle: {
      s: '<circle cx="12" cy="12" r="8.4"/><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6"/>'
    },
    menu: {
      s: '<path d="M4.4 7h15.2M4.4 12h15.2M4.4 17h15.2"/>'
    },
    grid: {
      s: '<rect x="4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.6"/>'
    },
    list: {
      s: '<path d="M8.6 7h11.4M8.6 12h11.4M8.6 17h11.4"/><circle cx="4.6" cy="7" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.6" cy="17" r="1.1" fill="currentColor" stroke="none"/>'
    },
    tag: {
      s: '<path d="M4.2 11.4V5.6a1.4 1.4 0 0 1 1.4-1.4h5.8l8.4 8.4a1.6 1.6 0 0 1 0 2.3l-5.1 5.1a1.6 1.6 0 0 1-2.3 0z"/><circle cx="8.4" cy="8.4" r="1.4"/>'
    },
    wallet: {
      s: '<rect x="3.4" y="6.4" width="17.2" height="12" rx="2.6"/><path d="M3.4 10.6h17.2"/><circle cx="16.6" cy="14.6" r="1.2" fill="currentColor" stroke="none"/>'
    },
    calendar_check: {
      s: '<rect x="3.6" y="5.6" width="16.8" height="14.8" rx="2.4"/><path d="M3.6 10h16.8M8.4 3.4v4M15.6 3.4v4"/><path d="m9 14.6 2.2 2.2 4-4"/>'
    },
    timer: {
      s: '<circle cx="12" cy="13.4" r="7.2"/><path d="M12 9.8v3.8l2.6 1.6"/><path d="M9.4 3.4h5.2"/>'
    },
    heart: {
      s: '<path d="M12 19.6S3.8 14.9 3.8 9.4A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 8.2 2.1c0 5.5-8.2 10.2-8.2 10.2z"/>',
      f: '<path d="M12 19.6S3.8 14.9 3.8 9.4A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 8.2 2.1c0 5.5-8.2 10.2-8.2 10.2z"/>'
    },
    run: {
      s: '<circle cx="14.4" cy="5.2" r="2"/><path d="m9.6 20 2.2-4.4-2-2.6.8-4.6 3.2 2.4 3 .6"/><path d="m11.8 15.6-3.4 1.2M13.4 9.8 9 11"/>'
    },
    bike: {
      s: '<circle cx="6" cy="16.6" r="3.4"/><circle cx="18" cy="16.6" r="3.4"/><path d="M9.2 16.6h5.4l-2.4-7.2H9.6"/><path d="M12.2 9.4h3.6l2.2 7.2"/><path d="M7.6 9.4h2.4"/>'
    },
    rope: {
      s: '<path d="M6.6 4.6v3.2a5.4 5.4 0 0 0 10.8 0V4.6"/><path d="M6.6 4.6h2.6M14.8 4.6h2.6"/><path d="M12 18.6v1.8"/>'
    },
    kettlebell: {
      s: '<path d="M9 9.4a3 3 0 1 1 6 0"/><path d="M8.4 9.4h7.2l1.6 7.2a3.4 3.4 0 0 1-3.3 4.2h-3.8a3.4 3.4 0 0 1-3.3-4.2z"/>',
      f: '<path d="M8.4 9.4h7.2l1.6 7.2a3.4 3.4 0 0 1-3.3 4.2h-3.8a3.4 3.4 0 0 1-3.3-4.2z"/>'
    },
    yoga: {
      s: '<circle cx="12" cy="5.4" r="2"/><path d="M12 8.2v5.2"/><path d="M12 13.4 8 16.6M12 13.4l4 3.2"/><path d="M6 19.6h12"/>'
    },
    stretch: {
      s: '<circle cx="7" cy="6" r="2"/><path d="M7 8.4v4.2l3.6 2.4"/><path d="M10.6 15 8 19.6"/><path d="M7 10.4h6.6l3.2-2.6"/>'
    },
    swim: {
      s: '<circle cx="8.4" cy="7.4" r="2"/><path d="M4.2 12.6c1.8-1.2 3.6-1.2 5.4 0l2.4 1.6c1.8 1.2 3.6 1.2 5.4 0l2.4-1.6"/><path d="M4.2 17.4c1.8-1.2 3.6-1.2 5.4 0l2.4 1.6c1.8 1.2 3.6 1.2 5.4 0l2.4-1.6"/>'
    },
    pause: {
      s: '<rect x="7" y="5" width="3.6" height="14" rx="1.4"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.4"/>'
    },
    stop: {
      s: '<rect x="6" y="6" width="12" height="12" rx="2.4"/>'
    },
    file: {
      s: '<path d="M13.4 3.6H7.4a2 2 0 0 0-2 2v12.8a2 2 0 0 0 2 2h9.2a2 2 0 0 0 2-2V8.8z"/><path d="M13.4 3.6v5.2h5.2"/>'
    },
    moon: {
      s: '<path d="M20 14.2A8.4 8.4 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2z"/>'
    },
    wifi: {
      s: '<path d="M3.4 9.2a13 13 0 0 1 17.2 0"/><path d="M6.6 12.6a8.6 8.6 0 0 1 10.8 0"/><path d="M9.8 16a4.2 4.2 0 0 1 4.4 0"/><circle cx="12" cy="19.2" r="1.1" fill="currentColor" stroke="none"/>'
    },
    battery: {
      s: '<rect x="2.8" y="8" width="16.4" height="8" rx="2.4"/><path d="M21.4 11v2"/><rect x="5.2" y="10.2" width="8" height="3.6" rx="1" fill="currentColor" stroke="none"/>'
    },
    tablet: {
      s: '<rect x="4.6" y="3.2" width="14.8" height="17.6" rx="2.6"/><path d="M10.6 17.6h2.8"/>'
    },
    headphones: {
      s: '<path d="M4.4 15.6v-3a7.6 7.6 0 0 1 15.2 0v3"/><rect x="2.6" y="14.4" width="4" height="6" rx="1.6"/><rect x="17.4" y="14.4" width="4" height="6" rx="1.6"/>'
    },
    unlock: {
      s: '<rect x="4.4" y="10.4" width="15.2" height="9.8" rx="2.4"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.4-1.2"/>'
    },
    medal: {
      s: '<circle cx="12" cy="15.4" r="4.6"/><path d="m8.4 11.4-2.6-7h4.2l2 4.6 2-4.6h4.2l-2.6 7"/>'
    },
    pie: {
      s: '<path d="M12 3.8a8.2 8.2 0 1 0 8.2 8.2H12z"/><path d="M12 3.8v8.2h8.2A8.2 8.2 0 0 0 12 3.8z"/>'
    },
    video: {
      s: '<rect x="3" y="6.4" width="12.4" height="11.2" rx="2.4"/><path d="m15.4 12 5.6-3.4v6.8z"/>'
    },
    percent: {
      s: '<path d="M6.6 17.4 17.4 6.6"/><circle cx="8" cy="8" r="2.2"/><circle cx="16" cy="16" r="2.2"/>'
    },
    dollars: {
      s: '<path d="M12 3.4v17.2"/><path d="M15.8 7.4a3.4 3.4 0 0 0-3.4-2.2h-1.2a3 3 0 0 0 0 6h1.8a3 3 0 0 1 0 6h-1.4a3.6 3.6 0 0 1-3.6-2.4"/>'
    }
  };

  /* names the app asks for that share a drawing */
  var ALIAS = {
    book: 'book_open', barchart: 'chart', spark: 'sparkles', food: 'utensils',
    train: 'dumbbell', prog: 'chart', acc: 'user', cam: 'camera',
    scale_: 'scale', water: 'droplet', plate_: 'plate'
  };

  function nrvIcon(name, size, cls) {
    var key = ALIAS[name] || name;
    var ic = P[key] || P.sparkles;
    var s = size || 20;
    return '<svg class="isvg' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="' + s + '" height="' + s + '"' +
      ' aria-hidden="true" focusable="false">' +
      '<g class="icf' + (ic.solid ? ' solid' : '') + '">' + (ic.f || ic.s) + '</g>' +
      '<g class="ico">' + ic.s + '</g></svg>';
  }

  window.NRV_ICONS = P;
  window.nrvIcon = nrvIcon;
})();
