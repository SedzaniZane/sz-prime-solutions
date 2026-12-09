# SZ Prime Solutions website design

The master brand appears first. Use the existing shield and the operating-unit names in [project memory](docs/project-memory.md). Public copy should tell visitors what SZ Prime can help with, what to send and how to contact us. Use South African English and use “enquire” for a service request.

## Colour and typography

| Role | Current value |
| --- | --- |
| Background | `#f5f7f8` |
| Card | `#ffffff` |
| Main text | `#14202b` |
| Muted text | `#66727d` |
| Brand teal | `#0f4c5c` |
| Dark teal | `#0b3440` |
| Gold accent | `#c7a96b` |
| Border | `#dde4e7` |

The base uses Inter when locally available, followed by system sans-serif fonts. Public headings scale with the viewport. Keep paragraph widths comfortable, allow long service names to wrap and retain user-controlled zoom.

## Navigation and contact

Keep Home and WhatsApp in the bottom navigation. Back and Next follow the site order or the service directory order. Link names should describe their destination. Use visible keyboard focus and preserve a 44px minimum target for compact navigation and service links. Keep enough space below pages for the fixed bar and phone safe area.

A quote enquiry opens a user-reviewed draft in WhatsApp or email. Keep the service selection, location and brief optional. Use the website's existing configured contact details and keep the direct WhatsApp and email options available.

## Images and motion

Use the original Blender WebP illustrations for the homepage. Reserve space with image dimensions, prioritise the hero artwork and lazy-load the service group images. Use SVG for navigation icons and simple loading illustrations. Each service scene uses native route loading with bounded CSS animation. The still illustration and status text must remain clear with reduced motion enabled. Avoid artificial delays and keep navigation accessible while a route loads.

Before release, check small-screen layout, keyboard focus order, zoom, contrast, reduced motion, the enquiry links and the reachability of the footer with the fixed navigation present. Record measurements separately from design targets.
