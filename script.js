/*
 * Reiseplaner application logic
 *
 * This script wires together the interactive components of the travel planner:
 * - A draggable idea list where users collect travel ideas
 * - Region‑based suggestions that populate the idea list
 * - A calendar (FullCalendar) where ideas can be scheduled by dragging
 * - A map (Leaflet) that shows the geographical locations of scheduled events
 */

document.addEventListener('DOMContentLoaded', function () {
  /*
   * Predefined suggestions for each supported region. Each suggestion
   * contains a title, a description and geographic coordinates. Many of
   * these coordinates are sourced from reliable mapping services. For
   * example, the Mercedes‑Benz Museum in Stuttgart is located at
   * 48.790108° N, 9.232493° E, according to a cultural website about the
   * museum【228283634647130†L89-L103】. The Stuttgart TV tower (Fernsehturm)
   * stands at 48.755749° N, 9.190182° E【435404585766287†L11-L19】 and the
   * Englischer Garten in Munich lies at 48.152779° N, 11.591944° E【976423986533354†L11-L23】.
   * The Brandenburger Tor (Brandenburg Gate) in Berlin sits at
   * 52.516266° N, 13.377775° E【628256398805365†L11-L22】 and Alexanderplatz
   * is located at 52.521992° N, 13.413244° E【185085532531739†L11-L18】. These
   * coordinates allow us to place markers on the map when events are
   * scheduled.
   */
  const regionSuggestions = {
    Stuttgart: [
      {
        title: 'Mercedes‑Benz Museum',
        description: 'Automobilmuseum mit interaktiver Ausstellung.',
        lat: 48.790108,
        lng: 9.232493
      },
      {
        title: 'Fernsehturm Stuttgart',
        description: 'Fernsehturm mit Aussichtsplattform und Café.',
        lat: 48.755749,
        lng: 9.190182
      },
      {
        title: 'Wilhelma Zoo & Botanischer Garten',
        description: 'Großer Zoo mit botanischem Garten.',
        lat: 48.803164,
        lng: 9.201833
      }
    ],
    Berlin: [
      {
        title: 'Brandenburger Tor',
        description: 'Historisches Stadttor und Symbol der Einheit.',
        lat: 52.516266,
        lng: 13.377775
      },
      {
        title: 'Alexanderplatz',
        description: 'Belebter Platz und Verkehrsknotenpunkt in Berlin‑Mitte.',
        lat: 52.521992,
        lng: 13.413244
      }
    ],
    München: [
      {
        title: 'Marienplatz',
        description: 'Zentrales Stadtzentrum mit Glockenspiel.',
        lat: 48.137371,
        lng: 11.575328
      },
      {
        title: 'Englischer Garten',
        description: 'Großer Stadtpark mit Biergärten.',
        lat: 48.152779,
        lng: 11.591944
      }
    ]
  };

  /* DOM elements */
  const regionSelect = document.getElementById('region-select');
  const suggestionsContainer = document.getElementById('suggestions');
  const ideaList = document.getElementById('idea-list');
  const addIdeaForm = document.getElementById('add-idea-form');

  /* Initialize the map using Leaflet */
  const map = L.map('map');
  map.setView([50.5, 10.0], 5); // initial view over Germany
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  const markers = [];

  /* Initialize the calendar */
  const calendarEl = document.getElementById('calendar');
  const calendar = new FullCalendar.Calendar(calendarEl, {
    locale: 'de',
    initialView: 'dayGridMonth',
    height: '100%',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,listWeek'
    },
    editable: true,
    droppable: true,
    selectable: true,
    drop: function(info) {
      // Remove the dragged element after dropping
      if (info.draggedEl.parentNode) {
        info.draggedEl.parentNode.removeChild(info.draggedEl);
      }
    },
    eventReceive: function(info) {
      // When a new event is created from a draggable element, add a marker if coordinates exist
      const event = info.event;
      const { lat, lng } = event.extendedProps;
      if (lat && lng) {
        const marker = L.marker([lat, lng])
          .addTo(map)
          .bindPopup(`<strong>${event.title}</strong><br/>${event.start.toLocaleDateString('de-DE')}`);
        markers.push({ id: event.id, marker });
        // Centre the map on the new marker to give immediate feedback
        map.panTo([lat, lng], { animate: true, duration: 0.5 });
      }
    },
    eventDrop: function(info) {
      // Update the popup content for the corresponding marker when an event is moved
      const event = info.event;
      const markerEntry = markers.find(m => m.id === event.id);
      if (markerEntry) {
        markerEntry.marker.setPopupContent(`<strong>${event.title}</strong><br/>${event.start.toLocaleDateString('de-DE')}`);
      }
    }
  });
  calendar.render();

  /* Make idea list items draggable using FullCalendar's Draggable */
  new FullCalendar.Draggable(ideaList, {
    itemSelector: '.idea-item',
    eventData: function(eventEl) {
      // Create event data from HTML attributes
      return {
        title: eventEl.getAttribute('data-title'),
        allDay: true,
        backgroundColor: '#68d391',
        borderColor: '#38a169',
        textColor: '#ffffff',
        extendedProps: {
          description: eventEl.getAttribute('data-description') || '',
          lat: eventEl.getAttribute('data-lat'),
          lng: eventEl.getAttribute('data-lng')
        }
      };
    }
  });

  /* Load suggestions for the selected region */
  function loadSuggestions(region) {
    suggestionsContainer.innerHTML = '';
    const suggestions = regionSuggestions[region] || [];
    suggestions.forEach(sug => {
      const wrapper = document.createElement('div');
      wrapper.className = 'suggestion-item';
      const titleEl = document.createElement('strong');
      titleEl.textContent = sug.title;
      const descEl = document.createElement('p');
      descEl.textContent = sug.description;
      const btn = document.createElement('button');
      btn.className = 'add-btn';
      btn.textContent = 'Zur Ideensammlung';
      btn.addEventListener('click', () => {
        addIdeaToList(sug);
      });
      wrapper.appendChild(titleEl);
      wrapper.appendChild(descEl);
      wrapper.appendChild(btn);
      suggestionsContainer.appendChild(wrapper);
    });
  }

  /* Helper to create a new idea element in the idea list */
  function addIdeaToList(obj) {
    const item = document.createElement('div');
    item.className = 'idea-item';
    item.setAttribute('data-title', obj.title);
    item.setAttribute('data-description', obj.description || '');
    item.setAttribute('data-lat', obj.lat || '');
    item.setAttribute('data-lng', obj.lng || '');
    const titleEl = document.createElement('strong');
    titleEl.textContent = obj.title;
    const descEl = document.createElement('p');
    descEl.textContent = obj.description || '';
    item.appendChild(titleEl);
    item.appendChild(descEl);
    ideaList.appendChild(item);
  }

  /* Respond to region changes */
  regionSelect.addEventListener('change', function () {
    loadSuggestions(this.value);
  });

  /* Handle custom idea submissions */
  addIdeaForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const formData = new FormData(addIdeaForm);
    const title = formData.get('title').trim();
    if (!title) return;
    const description = formData.get('description').trim();
    const lat = formData.get('lat') ? parseFloat(formData.get('lat')) : '';
    const lng = formData.get('lng') ? parseFloat(formData.get('lng')) : '';
    addIdeaToList({ title, description, lat, lng });
    addIdeaForm.reset();
  });

  // Load initial suggestions for default selection
  loadSuggestions(regionSelect.value);
});