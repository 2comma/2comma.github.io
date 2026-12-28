/* Engine catalog renderer. DOM-safe: textContent only. Links must be https. */
(function () {
  var grid = document.getElementById('engine-grid');
  var status = document.getElementById('engine-status');
  if (!grid) return;

  var REMOTE = 'https://2comma.github.io/data/engines.json';
  var SAME_ORIGIN_DATA = '../data/engines.json';
  var LOCAL_FALLBACK = './engines.json';

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function httpsUrl(value) {
    if (typeof value !== 'string') return null;
    try {
      var u = new URL(value, location.href);
      if (u.protocol !== 'https:') return null;
      return u.href;
    } catch (e) {
      return null;
    }
  }

  function versionLabel(v) {
    if (v == null || v === '') return 'Unversioned';
    var s = String(v);
    return /^v/i.test(s) ? s : 'v' + s;
  }

  function bullets(items, cls) {
    var ul = el('ul', cls || 'engine-updates');
    if (!Array.isArray(items)) return ul;
    items.forEach(function (item) {
      if (item == null) return;
      var text = typeof item === 'string' ? item : (item && typeof item.text === 'string' ? item.text : '');
      if (!text) return;
      ul.appendChild(el('li', null, text));
    });
    return ul;
  }

  function linksList(links) {
    if (!Array.isArray(links) || !links.length) return null;
    var ul = el('ul', 'engine-links');
    links.forEach(function (link) {
      var href = null;
      var label = 'Link';
      if (typeof link === 'string') href = httpsUrl(link);
      else if (link && typeof link === 'object') {
        href = httpsUrl(link.href || link.url);
        if (typeof link.label === 'string' && link.label) label = link.label;
      }
      if (!href) return;
      var li = el('li');
      var a = el('a', 'engine-link', label);
      a.href = href;
      a.rel = 'noopener noreferrer';
      li.appendChild(a);
      ul.appendChild(li);
    });
    return ul.childNodes.length ? ul : null;
  }

  function detailNodes(version) {
    var frag = document.createDocumentFragment();
    var details = version && version.details;
    if (typeof details === 'string' && details.trim()) details = [details];
    if (Array.isArray(details) && details.length) {
      frag.appendChild(bullets(details, 'engine-details'));
    }
    var links = linksList(version && version.links);
    if (links) frag.appendChild(links);
    return frag;
  }

  function hasDetails(version) {
    if (!version) return false;
    var details = version.details;
    if (typeof details === 'string' && details.trim()) return true;
    if (Array.isArray(details) && details.some(function (d) { return typeof d === 'string' ? d : d && d.text; })) return true;
    if (Array.isArray(version.links) && version.links.length) {
      return version.links.some(function (link) {
        if (typeof link === 'string') return !!httpsUrl(link);
        return !!(link && httpsUrl(link.href || link.url));
      });
    }
    return false;
  }

  function versionSummary(version) {
    var bits = [versionLabel(version && version.version)];
    if (version && version.date) bits.push(String(version.date));
    return bits.join(' · ');
  }

  function fillVersionBody(parent, version) {
    if (version && Array.isArray(version.updates) && version.updates.length) {
      parent.appendChild(bullets(version.updates, 'engine-updates'));
    }
    parent.appendChild(detailNodes(version));
  }

  function hintText(olderCount, hasLatestDetails, open) {
    if (olderCount > 0) {
      return open
        ? 'Hide earlier versions'
        : 'Show earlier versions (' + olderCount + ')';
    }
    if (hasLatestDetails) {
      return open ? 'Hide details' : 'Show details';
    }
    return open ? 'Hide version info' : '1 version';
  }

  function setOpen(card, button, extra, open, olderCount, hasLatestDetails) {
    card.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    extra.hidden = !open;
    var hint = button.querySelector('.engine-hint');
    if (hint) hint.textContent = hintText(olderCount, hasLatestDetails, open);
  }

  function renderCard(engine, index) {
    var versions = Array.isArray(engine.versions) ? engine.versions.filter(function (v) { return v && typeof v === 'object'; }) : [];
    var latest = versions[0] || { version: null, updates: [] };
    var older = versions.slice(1);
    var latestHasDetails = hasDetails(latest);
    var id = 'engine-' + (engine.id ? String(engine.id).replace(/[^a-z0-9_-]/gi, '') : String(index));

    var card = el('article', 'engine-card');
    card.dataset.engineId = engine.id ? String(engine.id) : '';

    var button = el('button', 'engine-toggle');
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', id + '-extra');

    var top = el('div', 'engine-top');
    top.appendChild(el('h2', 'engine-name', engine.name || 'Untitled'));
    if (engine.category) top.appendChild(el('span', 'engine-cat', engine.category));
    button.appendChild(top);

    if (engine.description) button.appendChild(el('p', 'engine-desc', engine.description));

    var meta = el('div', 'engine-meta');
    meta.appendChild(el('span', 'engine-ver', versionLabel(latest.version)));
    if (latest.date) meta.appendChild(el('time', 'engine-date', latest.date));
    button.appendChild(meta);

    if (Array.isArray(latest.updates) && latest.updates.length) {
      button.appendChild(bullets(latest.updates, 'engine-updates'));
    }

    var hint = el('span', 'engine-hint', hintText(older.length, latestHasDetails, false));
    button.appendChild(hint);

    var extra = el('div', 'engine-extra');
    extra.id = id + '-extra';
    extra.hidden = true;

    if (latestHasDetails) {
      var latestBlock = el('details', 'engine-verblock');
      latestBlock.open = true;
      latestBlock.appendChild(el('summary', null, 'Latest details · ' + versionSummary(latest)));
      latestBlock.appendChild(detailNodes(latest));
      extra.appendChild(latestBlock);
    }

    if (older.length) {
      extra.appendChild(el('h3', null, 'Previous versions'));
      older.forEach(function (version) {
        var block = el('details', 'engine-verblock');
        block.open = false;
        block.appendChild(el('summary', null, versionSummary(version)));
        fillVersionBody(block, version);
        extra.appendChild(block);
      });
    } else if (!latestHasDetails) {
      extra.appendChild(el('p', 'engine-desc', 'No earlier versions.'));
    }

    var engineLinks = linksList(engine.links);
    if (engineLinks) extra.appendChild(engineLinks);

    card.appendChild(button);
    card.appendChild(extra);

    card.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('details, summary, a')) return;
      var open = button.getAttribute('aria-expanded') !== 'true';
      setOpen(card, button, extra, open, older.length, latestHasDetails);
    });

    return card;
  }

  function showStatus(message, isError) {
    if (!status) return;
    status.hidden = false;
    status.textContent = message;
    status.classList.toggle('is-error', !!isError);
  }

  function render(data) {
    grid.textContent = '';
    var engines = data && Array.isArray(data.engines) ? data.engines : null;
    if (!engines) {
      showStatus('Engine list is unavailable.', true);
      return;
    }
    if (!engines.length) {
      showStatus('No engines have been listed yet.', false);
      return;
    }
    if (status) status.hidden = true;
    engines.forEach(function (engine, index) {
      if (!engine || typeof engine !== 'object') return;
      grid.appendChild(renderCard(engine, index));
    });
    if (!grid.childNodes.length) showStatus('No engines have been listed yet.', false);
  }

  function loadJson(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  function sameOriginRemote() {
    try {
      return new URL(REMOTE).origin === location.origin;
    } catch (e) {
      return false;
    }
  }

  var sources = sameOriginRemote()
    ? [SAME_ORIGIN_DATA, LOCAL_FALLBACK]
    : [REMOTE, LOCAL_FALLBACK];

  loadJson(sources[0]).catch(function () {
    return loadJson(sources[1]);
  }).then(render).catch(function () {
    grid.textContent = '';
    showStatus('Could not load the engine list.', true);
  });
})();
