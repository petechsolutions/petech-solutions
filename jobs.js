// Listings are maintained in jobs.json. Dates use YYYY-MM-DD (Kenya time).
(async function () {
  const list = document.getElementById('job-list');
  const sector = document.getElementById('sector');
  let jobs = [];
  function render() {
    const today = new Intl.DateTimeFormat('en-CA', {timeZone:'Africa/Nairobi', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date());
    const part = type => today.find(p => p.type === type).value;
    const date = part('year') + '-' + part('month') + '-' + part('day');
    const active = jobs.filter(j => j && /^\d{4}-\d{2}-\d{2}$/.test(j.deadline || '') && j.deadline >= date && (sector.value === 'all' || j.sector === sector.value));
    list.replaceChildren();
    if (!active.length) {
      const p = document.createElement('p');
      p.textContent = 'No current listings in this category. Visit the recruitment websites below for opportunities.';
      list.append(p);
      return;
    }
    active.sort((a,b) => a.deadline.localeCompare(b.deadline));
    for (const job of active) {
      const card = document.createElement('article');
      card.className = 'benefit';
      const body = document.createElement('div');
      const heading = document.createElement('h3');
      heading.textContent = job.title || 'Job vacancy';
      body.append(heading);
      for (const value of [job.employer, job.location, 'Deadline: ' + job.deadline]) {
        if (value) { const p = document.createElement('p'); p.textContent = value; body.append(p); }
      }
      try {
        const url = new URL(job.url);
        if (url.protocol === 'https:') {
          const link = document.createElement('a');
          link.href = url.href; link.textContent = 'View application →'; link.target = '_blank'; link.rel = 'noopener';
          body.append(link);
        }
      } catch (_) {}
      card.append(body); list.append(card);
    }
  }
  sector.addEventListener('change', render);
  try {
    const response = await fetch('https://raw.githubusercontent.com/petechsolutions/petech-solutions/main/jobs.json', {cache:'no-cache'});
    if (!response.ok) throw new Error('Unable to load');
    const data = await response.json();
    const manual = await fetch('https://raw.githubusercontent.com/petechsolutions/petech-solutions/main/manual-jobs.json', {cache:'no-cache'}).then(r => r.ok ? r.json() : []).catch(() => []);
    jobs = [...(Array.isArray(data) ? data : []), ...(Array.isArray(manual) ? manual : [])];
    render();
  } catch (_) {
    list.textContent = 'Vacancies could not be loaded. Please try again or visit the recruitment websites below.';
  }
})();