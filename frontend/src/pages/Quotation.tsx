import React, { useState } from 'react';
import {
  Box, Typography, Button, TextField, Paper, Stepper, Step, StepLabel,
  Grid, IconButton, Card, MenuItem, Select, InputLabel, FormControl, Chip,
} from '@mui/material';
import {
  Download as DownloadIcon, Add as AddIcon, Remove as RemoveIcon,
  ArrowForward, ArrowBack, CheckCircle, ArrowBack as BackIcon,
} from '@mui/icons-material';
import jsPDF from 'jspdf';

// ─── Studio Info ──────────────────────────────────────────────────────────────
const STUDIO = {
  name: 'TAMIZH CLICKS STUDIO',
  tagline: 'CLICKS YOUR SWEET MOMENTS',
  location: 'TINDIVANAM',
  whatsapp: '+91 6379712404',
  instagram: '@THE_TAMIZH_CLICKS',
  email: 'TAMIZHCLICKS@GMAIL.COM',
  payName: 'TAMILVANAN',
};

// ─── Category Cards Config ────────────────────────────────────────────────────
const PACKAGE_CATEGORIES = [
  {
    name: 'Wedding',
    emoji: '💍',
    gradient: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 40%, #0f3460 100%)',
    accent: '#FFD700',
    description: 'Complete wedding day coverage',
    templates: 1,
  },
  {
    name: 'Baptism',
    emoji: '✝️',
    gradient: 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)',
    accent: '#ECF0F1',
    description: 'Sacred ceremony documentation',
    templates: 0,
  },
  {
    name: 'Baby Shoot',
    emoji: '🍼',
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    accent: '#fff',
    description: 'Precious newborn moments',
    templates: 0,
  },
  {
    name: 'Family Function',
    emoji: '👨‍👩‍👧‍👦',
    gradient: 'linear-gradient(135deg, #4e54c8 0%, #8f94fb 100%)',
    accent: '#fff',
    description: 'Family events & gatherings',
    templates: 0,
  },
  {
    name: 'Maternity',
    emoji: '🤰',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    accent: '#fff',
    description: 'Beautiful maternity portraits',
    templates: 0,
  },
  {
    name: 'Birthday',
    emoji: '🎂',
    gradient: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
    accent: '#1a1a1a',
    description: 'Birthday celebrations',
    templates: 0,
  },
  {
    name: 'Engagement',
    emoji: '💑',
    gradient: 'linear-gradient(135deg, #c94b4b 0%, #4b134f 100%)',
    accent: '#FFD700',
    description: 'Romantic engagement shoots',
    templates: 0,
  },
  {
    name: 'Pre-Wedding',
    emoji: '📸',
    gradient: 'linear-gradient(135deg, #232526 0%, #414345 100%)',
    accent: '#FFD700',
    description: 'Pre-wedding photography',
    templates: 0,
  },
];

const WEDDING_FUNCTIONS = ['Pre Wedding', 'Engagement', 'Haldi', 'Mehendi', 'Sangeeth', 'Wedding', 'Reception', 'Post Wedding'];
const OTHER_FUNCTIONS = ['Main Event', 'Pre-Event', 'Post-Event'];
const PRODUCTION_SERVICES = ['Photographer', 'Videographer', 'Candid'];
const POST_PROD = ['Graded Photos', 'Highlight Video', 'Wedding Film (30 Min)', 'Reels', 'Teaser'];
const PHYSICAL_DELIVERABLES = ['Photo Frame', 'Pendrive', 'Table Top Calendar', 'Photo Album'];
const ADDITIONAL_SERVICES = ['Drone', 'LED Wall', 'Live Streaming'];

const TERMS = [
  'Client must provide food, travel & stay expenses for the team.',
  'Client must clear 50% of the amount before 7 days of the event.',
  'Raw / unedited videos will not be provided under any circumstances.',
  'Hard disk of 1TB must be provided at the time of advance payment.',
  'Photos will be shared on Kwikpic app, auto-deleted after 30 days.',
  'If travel expense is involved, it must be cleared within 7 days after the event.',
  'The photographer may post photos on social media for portfolio purposes.',
  'Studio backup will be deleted 1 month after drive handover.',
];

const CANCELLATION = [
  'If the client cancels or postpones, the advance amount is non-refundable.',
  'Rescheduling is subject to mutual agreement between both parties.',
  'Cancellation due to weather / act of god / 3rd party — amount is non-refundable.',
];

const fmtDate = (d: string) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtAmt = (n: number) => `Rs.${n.toLocaleString('en-IN')}`;

// ─── Main Component ───────────────────────────────────────────────────────────
export const Quotation: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  // Form state
  const [customerName, setCustomerName] = useState('');
  const [coupleName, setCoupleName] = useState('');
  const [mobile, setMobile] = useState('');
  const [location, setLocation] = useState('');
  const [venue, setVenue] = useState('');
  const [marriageDate, setMarriageDate] = useState('');
  const [marriageTiming, setMarriageTiming] = useState('');
  const [receptionDate, setReceptionDate] = useState('');
  const [receptionTiming, setReceptionTiming] = useState('');
  const [receptionVenue, setReceptionVenue] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTiming, setEventTiming] = useState('');
  const [coverage, setCoverage] = useState<'Bride' | 'Groom' | 'Bride + Groom'>('Bride + Groom');
  const [selectedFunctions, setSelectedFunctions] = useState<string[]>(['Wedding', 'Reception']);
  const [production, setProduction] = useState<Record<string, Record<string, number>>>({});
  const [postProd, setPostProd] = useState<Record<string, number>>({});
  const [physDelivery, setPhysDelivery] = useState<Record<string, number>>({});
  const [addlServices, setAddlServices] = useState<Record<string, number>>({});
  const [finalPrice, setFinalPrice] = useState('');
  const [bookingPct, setBookingPct] = useState(30);
  const [afterEventPct, setAfterEventPct] = useState(50);
  const [deliveryPct, setDeliveryPct] = useState(20);

  const isWedding = selectedCategory === 'Wedding';
  const total = parseFloat(finalPrice) || 0;
  const bookingAmt = Math.round((total * bookingPct) / 100);
  const afterEventAmt = Math.round((total * afterEventPct) / 100);
  const deliveryAmt = Math.round((total * deliveryPct) / 100);

  const STEPS = isWedding
    ? ['Event Details', 'Coverage', 'Functions', 'Production', 'Post-Production', 'Deliverables', 'Payment']
    : ['Event Details', 'Functions', 'Production', 'Post-Production', 'Deliverables', 'Payment'];

  const logicalStep = isWedding ? step : step >= 1 ? step + 1 : step;

  const toggleFunction = (fn: string) =>
    setSelectedFunctions(prev => prev.includes(fn) ? prev.filter(f => f !== fn) : [...prev, fn]);

  const getProdQty = (fn: string, svc: string) => production[fn]?.[svc] ?? 1;
  const setProdQty = (fn: string, svc: string, val: number) =>
    setProduction(prev => ({ ...prev, [fn]: { ...(prev[fn] || {}), [svc]: Math.max(0, val) } }));

  const getPostQty = (item: string) => postProd[item] ?? 0;
  const setPostQty = (item: string, val: number) =>
    setPostProd(prev => ({ ...prev, [item]: Math.max(0, val) }));

  const getPhysQty = (item: string) => physDelivery[item] ?? 1;
  const setPhysQty = (item: string, val: number) =>
    setPhysDelivery(prev => ({ ...prev, [item]: Math.max(0, val) }));

  const getAddlQty = (item: string) => addlServices[item] ?? 0;
  const setAddlQty = (item: string, val: number) =>
    setAddlServices(prev => ({ ...prev, [item]: Math.max(0, val) }));

  const functionList = isWedding ? WEDDING_FUNCTIONS : OTHER_FUNCTIONS;

  const scopeLines = selectedFunctions.flatMap(fn => {
    const parts = PRODUCTION_SERVICES.filter(svc => getProdQty(fn, svc) > 0).map(svc => `${getProdQty(fn, svc)} ${svc}`);
    return parts.length ? [`${fn}: ${parts.join(', ')}`] : [];
  });
  const postLines = POST_PROD.filter(p => getPostQty(p) > 0).map(p => `${p} x${getPostQty(p)}`);
  const deliveryLines = [
    ...PHYSICAL_DELIVERABLES.filter(p => getPhysQty(p) > 0).map(p => `${p} x${getPhysQty(p)}`),
    ...ADDITIONAL_SERVICES.filter(a => getAddlQty(a) > 0).map(a => `${a} x${getAddlQty(a)}`),
  ];

  // ── Open category wizard ──
  const openCategory = (name: string) => {
    setSelectedCategory(name);
    setStep(0);
    setSelectedFunctions(name === 'Wedding' ? ['Wedding', 'Reception'] : ['Main Event']);
  };

  // ── Back to packages ──
  const backToPackages = () => {
    setSelectedCategory(null);
    setStep(0);
    setCustomerName(''); setCoupleName(''); setMobile(''); setLocation('');
    setVenue(''); setMarriageDate(''); setMarriageTiming('');
    setReceptionDate(''); setReceptionTiming(''); setReceptionVenue('');
    setEventDate(''); setEventTiming(''); setFinalPrice('');
    setProduction({}); setPostProd({}); setPhysDelivery({}); setAddlServices({});
  };

  // ── jsPDF Generator ────────────────────────────────────────────────────────
  const handleDownload = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const W = 210;
    const margin = 14;
    const gold: [number, number, number] = [184, 134, 11];
    const dark: [number, number, number] = [26, 26, 26];
    const white: [number, number, number] = [255, 255, 255];
    const light: [number, number, number] = [249, 249, 249];
    const category = selectedCategory || '';

    const fillRect = (x: number, y: number, w: number, h: number, r: number, g: number, b: number) => {
      doc.setFillColor(r, g, b); doc.rect(x, y, w, h, 'F');
    };
    const hLine = (y: number, x1 = margin, x2 = W - margin, r = 220, g = 220, b = 220) => {
      doc.setDrawColor(r, g, b); doc.line(x1, y, x2, y);
    };
    const txt = (t: string, x: number, y: number, opts?: any) => doc.text(t, x, y, opts);

    // PAGE 1
    let y = 0;
    fillRect(0, 0, W, 24, ...dark);
    doc.setFillColor(...gold); doc.circle(margin + 7, 12, 7, 'F');
    doc.setFontSize(9); doc.setTextColor(...dark); doc.setFont('helvetica', 'bold');
    txt('TC', margin + 4.5, 14.5);
    doc.setFontSize(13); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt(STUDIO.name, margin + 18, 10);
    doc.setFontSize(7); doc.setTextColor(180, 180, 180); doc.setFont('helvetica', 'normal');
    txt(STUDIO.tagline, margin + 18, 15);
    txt(STUDIO.whatsapp, W - margin, 8, { align: 'right' });
    txt(STUDIO.instagram, W - margin, 13, { align: 'right' });
    txt(STUDIO.email, W - margin, 18, { align: 'right' });

    fillRect(0, 24, W, 2, ...gold);
    y = 32;

    doc.setFontSize(18); doc.setTextColor(...dark); doc.setFont('helvetica', 'bold');
    txt('QUOTATION', margin, y);
    doc.setFontSize(8); doc.setTextColor(120, 120, 120); doc.setFont('helvetica', 'normal');
    txt(`Issued: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`, margin, y + 6);
    fillRect(W - margin - 42, y - 7, 42, 10, ...gold);
    doc.setFontSize(8); doc.setTextColor(...dark); doc.setFont('helvetica', 'bold');
    txt(category.toUpperCase(), W - margin - 21, y - 1, { align: 'center' });
    y += 14;

    // Client Details — full width
    const boxH = isWedding ? 58 : 42;
    fillRect(margin, y, W - margin * 2, boxH, ...light);
    doc.setDrawColor(220, 220, 220); doc.rect(margin, y, W - margin * 2, boxH);
    doc.setFontSize(7.5); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt('CLIENT DETAILS', margin + 4, y + 6);
    hLine(y + 8, margin + 2, W - margin - 2);

    const clientRows: string[][] = [
      ['Name', customerName || '—'],
      ...(isWedding && coupleName ? [['Couple', coupleName]] : []),
      ['Mobile', mobile || '—'],
      ['Location', location || '—'],
      ...(isWedding
        ? [
            ['Marriage Venue', venue || '—'],
            ['Marriage Date', `${fmtDate(marriageDate)}${marriageTiming ? ' ' + marriageTiming : ''}`],
            ['Reception Venue', receptionVenue || '—'],
            ['Reception Date', `${fmtDate(receptionDate)}${receptionTiming ? ' ' + receptionTiming : ''}`],
            ['Coverage', coverage],
          ]
        : [['Venue', venue || '—'], ['Date', `${fmtDate(eventDate)}${eventTiming ? ' ' + eventTiming : ''}`]]),
    ];

    const col1 = clientRows.filter((_, i) => i % 2 === 0);
    const col2 = clientRows.filter((_, i) => i % 2 === 1);
    const halfW = (W - margin * 2 - 8) / 2;
    let rowY = y + 14;
    const maxRows = Math.max(col1.length, col2.length);
    for (let i = 0; i < maxRows; i++) {
      if (col1[i]) {
        doc.setFontSize(7); doc.setTextColor(140, 140, 140); doc.setFont('helvetica', 'normal');
        txt(col1[i][0] + ':', margin + 4, rowY);
        doc.setTextColor(...dark); doc.setFont('helvetica', 'bold');
        txt(col1[i][1], margin + 30, rowY, { maxWidth: halfW - 28 });
      }
      if (col2[i]) {
        doc.setFontSize(7); doc.setTextColor(140, 140, 140); doc.setFont('helvetica', 'normal');
        txt(col2[i][0] + ':', margin + halfW + 8, rowY);
        doc.setTextColor(...dark); doc.setFont('helvetica', 'bold');
        txt(col2[i][1], margin + halfW + 34, rowY, { maxWidth: halfW - 28 });
      }
      rowY += 6;
    }
    y += boxH + 6;

    // Scope
    doc.setFontSize(7.5); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt('SCOPE OF COVERAGE', margin, y + 4);
    hLine(y + 6, margin, W - margin, ...gold);
    y += 10;
    const allScope = [...scopeLines, ...postLines, ...deliveryLines];
    if (allScope.length === 0) {
      doc.setFontSize(7); doc.setTextColor(160, 160, 160); doc.setFont('helvetica', 'italic');
      txt('(No scope items selected)', margin + 4, y + 4);
      y += 10;
    } else {
      const colHalf = (W - margin * 2 - 4) / 2;
      allScope.forEach((line, i) => {
        const cx = i % 2 === 0 ? margin : margin + colHalf + 4;
        fillRect(cx, y - 3, colHalf, 7, ...light);
        doc.setDrawColor(220, 220, 220); doc.rect(cx, y - 3, colHalf, 7);
        doc.setFontSize(7); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
        txt('\u25c6', cx + 2, y + 1.5);
        doc.setTextColor(...dark); doc.setFont('helvetica', 'normal');
        txt(line, cx + 7, y + 1.5, { maxWidth: colHalf - 9 });
        if (i % 2 === 1) y += 9;
      });
      if (allScope.length % 2 !== 0) y += 9;
    }
    y += 4;

    // Payment Table
    doc.setFontSize(7.5); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt('PAYMENT SCHEDULE', margin, y + 4);
    hLine(y + 6, margin, W - margin, ...gold);
    y += 10;
    fillRect(margin, y, W - margin * 2, 8, ...dark);
    doc.setFontSize(8); doc.setTextColor(...white); doc.setFont('helvetica', 'bold');
    txt('Milestone', margin + 4, y + 5.5);
    txt('Percentage', W / 2, y + 5.5, { align: 'center' });
    txt('Amount', W - margin - 4, y + 5.5, { align: 'right' });
    y += 8;
    [
      { label: 'Booking Advance', pct: bookingPct, amt: bookingAmt },
      { label: 'After Event', pct: afterEventPct, amt: afterEventAmt },
      { label: 'On Delivery', pct: deliveryPct, amt: deliveryAmt },
    ].forEach((row, i) => {
      fillRect(margin, y, W - margin * 2, 8, i % 2 === 0 ? 255 : 249, i % 2 === 0 ? 255 : 249, i % 2 === 0 ? 255 : 249);
      doc.setDrawColor(230, 230, 230); doc.rect(margin, y, W - margin * 2, 8);
      doc.setFontSize(8); doc.setTextColor(...dark); doc.setFont('helvetica', 'normal');
      txt(row.label, margin + 4, y + 5.5);
      doc.setFont('helvetica', 'bold');
      txt(`${row.pct}%`, W / 2, y + 5.5, { align: 'center' });
      txt(row.amt > 0 ? fmtAmt(row.amt) : '—', W - margin - 4, y + 5.5, { align: 'right' });
      y += 8;
    });
    fillRect(margin, y, W - margin * 2, 10, ...dark);
    doc.setFontSize(9); doc.setTextColor(...white); doc.setFont('helvetica', 'bold');
    txt('Total Package Amount', margin + 4, y + 7);
    doc.setTextColor(...gold);
    txt(total > 0 ? fmtAmt(total) : '—', W - margin - 4, y + 7, { align: 'right' });

    // PAGE 2
    doc.addPage(); y = 0;
    fillRect(0, 0, W, 20, ...dark);
    doc.setFillColor(...gold); doc.circle(margin + 5, 10, 5, 'F');
    doc.setFontSize(7); doc.setTextColor(...dark); doc.setFont('helvetica', 'bold');
    txt('TC', margin + 2.5, 11.5);
    doc.setFontSize(11); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt(STUDIO.name, margin + 14, 11);
    doc.setFontSize(8); doc.setTextColor(180, 180, 180); doc.setFont('helvetica', 'normal');
    txt('Terms & Conditions', W - margin, 11, { align: 'right' });
    fillRect(0, 20, W, 2, ...gold);
    y = 28;

    doc.setFontSize(8.5); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt('TERMS & CONDITIONS', margin, y); y += 5;
    hLine(y, margin, W - margin, ...gold); y += 5;
    TERMS.forEach(t => {
      fillRect(margin, y - 2.5, 2.5, 5, ...gold);
      doc.setFontSize(7.5); doc.setTextColor(50, 50, 50); doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(t, W - margin * 2 - 8);
      lines.forEach((l: string) => { txt(l, margin + 6, y + 1); y += 5; });
      y += 1;
    });
    y += 4;

    doc.setFontSize(8.5); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt('CANCELLATION POLICY', margin, y); y += 5;
    hLine(y, margin, W - margin, ...dark); y += 5;
    CANCELLATION.forEach(c => {
      fillRect(margin, y - 2.5, 2.5, 5, ...dark);
      doc.setFontSize(7.5); doc.setTextColor(50, 50, 50); doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(c, W - margin * 2 - 8);
      lines.forEach((l: string) => { txt(l, margin + 6, y + 1); y += 5; });
      y += 1;
    });
    y += 4;

    fillRect(margin, y, W - margin * 2, 48, ...light);
    doc.setDrawColor(220, 220, 220); doc.rect(margin, y, W - margin * 2, 48);
    doc.setFontSize(8); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt('DELIVERABLES SUMMARY', margin + 4, y + 6);
    hLine(y + 8, margin + 2, W - margin - 2);
    let dy = y + 14;
    ['Edited photos delivered within 1 week via Google Drive / Kwikpic.',
      'Edited traditional video delivered within 4-6 weeks.',
      'Candid video (1-3 mins) delivered within 4-6 weeks.',
      'Reels on trending songs as agreed.',
      'Raw/unedited files will not be shared.',
      'Photos auto-deleted from Kwikpic after 30 days.',
      'Studio backup deleted 1 month after drive handover.',
    ].forEach(d => { doc.setFontSize(7.5); doc.setTextColor(50, 50, 50); doc.setFont('helvetica', 'normal'); txt('\u2022 ' + d, margin + 4, dy); dy += 5; });
    y += 54;

    hLine(y, margin, margin + 70, ...dark);
    hLine(y, W - margin - 70, W - margin, ...dark);
    y += 5;
    doc.setFontSize(7.5); doc.setTextColor(120, 120, 120); doc.setFont('helvetica', 'normal');
    txt('Client Signature', margin, y);
    txt('Authorized by', W - margin - 70, y);
    y += 5;
    doc.setFontSize(8); doc.setTextColor(...dark); doc.setFont('helvetica', 'bold');
    txt(customerName || '____________________', margin, y);
    txt(STUDIO.payName, W - margin - 70, y);
    y += 5;
    doc.setFontSize(7); doc.setTextColor(120, 120, 120); doc.setFont('helvetica', 'normal');
    txt('Date: ' + (isWedding ? fmtDate(marriageDate) : fmtDate(eventDate)), margin, y);
    txt(STUDIO.name, W - margin - 70, y);

    fillRect(0, 282, W, 15, ...dark);
    doc.setFontSize(8.5); doc.setTextColor(...gold); doc.setFont('helvetica', 'bold');
    txt(STUDIO.name, margin, 291);
    doc.setFontSize(7); doc.setTextColor(170, 170, 170); doc.setFont('helvetica', 'normal');
    txt(`${STUDIO.location} | ${STUDIO.email} | ${STUDIO.whatsapp}`, W - margin, 291, { align: 'right' });

    doc.save(`${customerName || 'Quotation'}_TamizhClicks.pdf`);
  };

  // ─── PACKAGES LANDING PAGE ────────────────────────────────────────────────
  if (!selectedCategory) {
    return (
      <Box sx={{ p: 4 }}>
        {/* Header */}
        <Box mb={4}>
          <Typography variant="overline" color="text.secondary" fontWeight="bold" letterSpacing={2}>
            STUDIO PACKAGES
          </Typography>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h3" fontWeight="bold" sx={{ lineHeight: 1.1 }}>Packages</Typography>
              <Typography color="text.secondary" mt={0.5}>
                Choose an event category to create a quotation.
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Category Grid */}
        <Grid container spacing={2.5}>
          {PACKAGE_CATEGORIES.map(cat => (
            <Grid item xs={12} sm={6} md={3} key={cat.name}>
              <Box
                onClick={() => openCategory(cat.name)}
                sx={{
                  position: 'relative',
                  height: 200,
                  borderRadius: 3,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  background: cat.gradient,
                  transition: 'transform 0.25s, box-shadow 0.25s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
                  },
                }}
              >
                {/* Emoji decoration */}
                <Box sx={{
                  position: 'absolute', top: 12, right: 16,
                  fontSize: 48, opacity: 0.25, lineHeight: 1,
                  userSelect: 'none',
                }}>
                  {cat.emoji}
                </Box>

                {/* Gradient overlay at bottom */}
                <Box sx={{
                  position: 'absolute', bottom: 0, left: 0, right: 0,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 100%)',
                  height: '60%',
                }} />

                {/* Text */}
                <Box sx={{ position: 'absolute', bottom: 16, left: 16, right: 16 }}>
                  <Typography fontWeight="bold" fontSize={20} color="white" sx={{ textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
                    {cat.name}
                  </Typography>
                  <Typography fontSize={11} color="rgba(255,255,255,0.8)" mt={0.3}>
                    {cat.description}
                  </Typography>
                  <Box display="flex" gap={1.5} mt={0.8}>
                    <Typography fontSize={10} color="rgba(255,255,255,0.6)">
                      {cat.templates} template{cat.templates !== 1 ? 's' : ''}
                    </Typography>
                    <Typography fontSize={10} color="rgba(255,255,255,0.4)">·</Typography>
                    <Typography fontSize={10} color="rgba(255,255,255,0.6)">
                      Click to create quote
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  // ─── QUOTATION WIZARD ─────────────────────────────────────────────────────
  const categoryInfo = PACKAGE_CATEGORIES.find(c => c.name === selectedCategory)!;

  const renderStep = () => {
    switch (logicalStep) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" fontWeight="bold" mb={0.5}>Step 1 · Event Details</Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>Enter client and event information.</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth required label="Client Name" value={customerName} onChange={e => setCustomerName(e.target.value)} />
              </Grid>
              {isWedding && (
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Couple Names" placeholder="e.g. Priya & Rahul" value={coupleName} onChange={e => setCoupleName(e.target.value)} />
                </Grid>
              )}
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Mobile / WhatsApp" value={mobile} onChange={e => setMobile(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Location / City" value={location} onChange={e => setLocation(e.target.value)} />
              </Grid>

              {isWedding ? (
                <>
                  <Grid item xs={12}>
                    <Box sx={{ p: 1.5, bgcolor: '#FFF8E1', borderRadius: 1, border: '1px solid #FFD700' }}>
                      <Typography fontWeight="bold" fontSize={13} color="#B8860B">
                        💍 Wedding — Fill Marriage & Reception dates separately
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Marriage Venue" value={venue} onChange={e => setVenue(e.target.value)} /></Grid>
                  <Grid item xs={12} sm={3}><TextField fullWidth type="date" label="Marriage Date" InputLabelProps={{ shrink: true }} value={marriageDate} onChange={e => setMarriageDate(e.target.value)} /></Grid>
                  <Grid item xs={12} sm={3}><TextField fullWidth label="Marriage Timing" placeholder="e.g. 7 AM" value={marriageTiming} onChange={e => setMarriageTiming(e.target.value)} /></Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Reception Venue" value={receptionVenue} onChange={e => setReceptionVenue(e.target.value)} /></Grid>
                  <Grid item xs={12} sm={3}><TextField fullWidth type="date" label="Reception Date" InputLabelProps={{ shrink: true }} value={receptionDate} onChange={e => setReceptionDate(e.target.value)} /></Grid>
                  <Grid item xs={12} sm={3}><TextField fullWidth label="Reception Timing" placeholder="e.g. 6 PM" value={receptionTiming} onChange={e => setReceptionTiming(e.target.value)} /></Grid>
                </>
              ) : (
                <>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Venue" value={venue} onChange={e => setVenue(e.target.value)} /></Grid>
                  <Grid item xs={12} sm={3}><TextField fullWidth type="date" label="Event Date" InputLabelProps={{ shrink: true }} value={eventDate} onChange={e => setEventDate(e.target.value)} /></Grid>
                  <Grid item xs={12} sm={3}><TextField fullWidth label="Timing" placeholder="e.g. 6 PM" value={eventTiming} onChange={e => setEventTiming(e.target.value)} /></Grid>
                </>
              )}
            </Grid>
          </Box>
        );

      case 1:
        return (
          <Box>
            <Typography variant="h6" fontWeight="bold" mb={0.5}>Step 2 · Coverage</Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>Who is this quotation prepared for?</Typography>
            <Grid container spacing={2}>
              {(['Bride', 'Groom', 'Bride + Groom'] as const).map(opt => (
                <Grid item xs={12} sm={4} key={opt}>
                  <Card onClick={() => setCoverage(opt)} sx={{
                    cursor: 'pointer', p: 3, textAlign: 'center',
                    border: coverage === opt ? '2px solid #1976d2' : '1px solid #ddd',
                    bgcolor: coverage === opt ? '#e3f2fd' : 'white', borderRadius: 2,
                    transition: 'all 0.2s',
                  }}>
                    <Typography fontSize={36} mb={1}>{opt === 'Bride' ? '👰' : opt === 'Groom' ? '🤵' : '💑'}</Typography>
                    <Typography fontWeight="bold" fontSize={16}>{opt}</Typography>
                    <Typography variant="body2" color="text.secondary" mt={1} fontSize={12}>
                      {opt === 'Bride' ? "Configure bride's coverage" : opt === 'Groom' ? "Configure groom's coverage" : 'Full wedding coverage'}
                    </Typography>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        );

      case 2:
        return (
          <Box>
            <Typography variant="h6" fontWeight="bold" mb={0.5}>Step 3 · Event Functions</Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>Select functions included in this project.</Typography>
            <Grid container spacing={2}>
              {functionList.map(fn => (
                <Grid item xs={6} sm={3} key={fn}>
                  <Box
                    onClick={() => toggleFunction(fn)}
                    sx={{
                      cursor: 'pointer', p: 2, textAlign: 'center', borderRadius: 2,
                      border: selectedFunctions.includes(fn) ? '2px solid #1976d2' : '1px solid #ddd',
                      bgcolor: selectedFunctions.includes(fn) ? '#e3f2fd' : 'white',
                      minHeight: 72, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.2s',
                    }}
                  >
                    {selectedFunctions.includes(fn) && <CheckCircle sx={{ color: '#1976d2', fontSize: 16, mb: 0.5 }} />}
                    <Typography fontWeight={selectedFunctions.includes(fn) ? 'bold' : 'normal'} fontSize={13}>{fn}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Box>
        );

      case 3:
        return (
          <Box>
            <Typography variant="h6" fontWeight="bold" mb={0.5}>Step 4 · Production Crew</Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>Set photographer/videographer quantities per function.</Typography>
            {selectedFunctions.map(fn => (
              <Paper key={fn} sx={{ p: 2, mb: 2, borderRadius: 2 }}>
                <Box display="flex" justifyContent="space-between" mb={1.5}>
                  <Typography fontWeight="bold">{fn}</Typography>
                  <Chip label={`${PRODUCTION_SERVICES.length} services`} size="small" />
                </Box>
                {PRODUCTION_SERVICES.map(svc => (
                  <Box key={svc} display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Box><Typography fontSize={14}>{svc}</Typography><Typography fontSize={11} color="text.secondary">Quantity</Typography></Box>
                    <Box display="flex" alignItems="center" gap={1}>
                      <IconButton size="small" sx={{ border: '1px solid #ddd' }} onClick={() => setProdQty(fn, svc, getProdQty(fn, svc) - 1)}><RemoveIcon fontSize="small" /></IconButton>
                      <Box sx={{ width: 36, textAlign: 'center', fontWeight: 'bold', fontSize: 16 }}>{getProdQty(fn, svc)}</Box>
                      <IconButton size="small" sx={{ border: '1px solid #ddd' }} onClick={() => setProdQty(fn, svc, getProdQty(fn, svc) + 1)}><AddIcon fontSize="small" /></IconButton>
                    </Box>
                  </Box>
                ))}
              </Paper>
            ))}
          </Box>
        );

      case 4:
        return (
          <Box>
            <Typography variant="h6" fontWeight="bold" mb={0.5}>Step 5 · Post-Production</Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>Set post-production quantities.</Typography>
            {POST_PROD.map(item => (
              <Paper key={item} sx={{ p: 2, mb: 1.5, borderRadius: 2 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Box><Typography fontSize={14}>{item}</Typography><Typography fontSize={11} color="text.secondary">Per item</Typography></Box>
                  <Box display="flex" alignItems="center" gap={1}>
                    <IconButton size="small" sx={{ border: '1px solid #ddd' }} onClick={() => setPostQty(item, getPostQty(item) - 1)}><RemoveIcon fontSize="small" /></IconButton>
                    <Box sx={{ width: 36, textAlign: 'center', fontWeight: 'bold', fontSize: 16 }}>{getPostQty(item)}</Box>
                    <IconButton size="small" sx={{ border: '1px solid #ddd' }} onClick={() => setPostQty(item, getPostQty(item) + 1)}><AddIcon fontSize="small" /></IconButton>
                  </Box>
                </Box>
              </Paper>
            ))}
          </Box>
        );

      case 5:
        return (
          <Box>
            <Typography variant="h6" fontWeight="bold" mb={0.5}>Step 6 · Deliverables & Services</Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>Set physical items and additional services.</Typography>
            <Typography fontWeight="bold" fontSize={12} color="text.secondary" mb={1}>PHYSICAL DELIVERABLES</Typography>
            {PHYSICAL_DELIVERABLES.map(item => (
              <Paper key={item} sx={{ p: 1.5, mb: 1, borderRadius: 2 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography fontSize={14}>{item}</Typography>
                  <Box display="flex" alignItems="center" gap={1}>
                    <IconButton size="small" sx={{ border: '1px solid #ddd' }} onClick={() => setPhysQty(item, getPhysQty(item) - 1)}><RemoveIcon fontSize="small" /></IconButton>
                    <Box sx={{ width: 36, textAlign: 'center', fontWeight: 'bold' }}>{getPhysQty(item)}</Box>
                    <IconButton size="small" sx={{ border: '1px solid #ddd' }} onClick={() => setPhysQty(item, getPhysQty(item) + 1)}><AddIcon fontSize="small" /></IconButton>
                  </Box>
                </Box>
              </Paper>
            ))}
            <Typography fontWeight="bold" fontSize={12} color="text.secondary" mt={2} mb={1}>ADDITIONAL SERVICES</Typography>
            {ADDITIONAL_SERVICES.map(item => (
              <Paper key={item} sx={{ p: 1.5, mb: 1, borderRadius: 2 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography fontSize={14}>{item}</Typography>
                  <Box display="flex" alignItems="center" gap={1}>
                    <IconButton size="small" sx={{ border: '1px solid #ddd' }} onClick={() => setAddlQty(item, getAddlQty(item) - 1)}><RemoveIcon fontSize="small" /></IconButton>
                    <Box sx={{ width: 36, textAlign: 'center', fontWeight: 'bold' }}>{getAddlQty(item)}</Box>
                    <IconButton size="small" sx={{ border: '1px solid #ddd' }} onClick={() => setAddlQty(item, getAddlQty(item) + 1)}><AddIcon fontSize="small" /></IconButton>
                  </Box>
                </Box>
              </Paper>
            ))}
          </Box>
        );

      case 6:
        return (
          <Box>
            <Typography variant="h6" fontWeight="bold" mb={0.5}>Step 7 · Payment & Commercial</Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>Set the final client price and payment schedule.</Typography>
            <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
              <Typography fontSize={12} color="text.secondary" mb={1}>FINAL CLIENT PRICE (₹)</Typography>
              <TextField fullWidth type="number" placeholder="e.g. 25000" value={finalPrice} onChange={e => setFinalPrice(e.target.value)}
                inputProps={{ style: { fontSize: 28, fontWeight: 'bold', padding: '8px 0' } }} />
              {total > 0 && <Typography fontSize={13} color="text.secondary" mt={1}>Total: <strong>₹{total.toLocaleString('en-IN')}</strong></Typography>}
            </Paper>
            <Typography fontWeight="bold" mb={2}>Payment Schedule</Typography>
            {[
              { label: 'Booking (Advance)', pct: bookingPct, setPct: setBookingPct, amt: bookingAmt, desc: 'Anchor milestone' },
              { label: 'After Event', pct: afterEventPct, setPct: setAfterEventPct, amt: afterEventAmt, desc: 'Payment milestone' },
              { label: 'On Delivery', pct: deliveryPct, setPct: setDeliveryPct, amt: deliveryAmt, desc: 'Payment milestone' },
            ].map(({ label, pct, setPct, amt, desc }) => (
              <Paper key={label} sx={{ p: 2, mb: 1.5, borderRadius: 2 }}>
                <Grid container alignItems="center" spacing={2}>
                  <Grid item xs={4}><Typography fontWeight="bold" fontSize={14}>{label}</Typography><Typography fontSize={11} color="text.secondary">{desc}</Typography></Grid>
                  <Grid item xs={4}><TextField size="small" type="number" label="%" fullWidth value={pct} onChange={e => setPct(Number(e.target.value))} inputProps={{ min: 0, max: 100 }} /></Grid>
                  <Grid item xs={4} textAlign="right">
                    <Typography fontSize={12} color="text.secondary">Amount</Typography>
                    <Typography fontWeight="bold" fontSize={16} color={amt > 0 ? 'primary' : 'text.disabled'}>{amt > 0 ? `₹${amt.toLocaleString('en-IN')}` : '—'}</Typography>
                  </Grid>
                </Grid>
              </Paper>
            ))}
            {total > 0 && (
              <Paper sx={{ p: 2, mt: 2, bgcolor: '#1a1a1a', borderRadius: 2 }}>
                <Box display="flex" justifyContent="space-between">
                  <Typography color="white" fontWeight="bold">Total</Typography>
                  <Typography color="#FFD700" fontWeight="bold" fontSize={20}>₹{total.toLocaleString('en-IN')}</Typography>
                </Box>
              </Paper>
            )}
          </Box>
        );

      default: return null;
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 900, mx: 'auto' }}>
      {/* Back link */}
      <Box
        display="flex" alignItems="center" gap={1} mb={2}
        sx={{ cursor: 'pointer', color: 'text.secondary', '&:hover': { color: 'primary.main' }, width: 'fit-content' }}
        onClick={backToPackages}
      >
        <BackIcon fontSize="small" />
        <Typography fontSize={13}>Back to Packages</Typography>
      </Box>

      {/* Category banner */}
      <Box sx={{
        mb: 3, p: 2.5, borderRadius: 2, background: categoryInfo.gradient,
        display: 'flex', alignItems: 'center', gap: 2,
      }}>
        <Typography fontSize={32}>{categoryInfo.emoji}</Typography>
        <Box>
          <Typography variant="overline" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 10, letterSpacing: 2 }}>
            STUDIO COSTING
          </Typography>
          <Typography variant="h5" fontWeight="bold" color="white">New {categoryInfo.name} Quotation</Typography>
          <Typography fontSize={12} sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Build a clear quotation for this {categoryInfo.name.toLowerCase()} project, one step at a time.
          </Typography>
        </Box>
        <Box ml="auto">
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={handleDownload}
            disabled={!customerName || !finalPrice}
            sx={{ bgcolor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' }, color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}
          >
            Download PDF
          </Button>
        </Box>
      </Box>

      {/* Stepper */}
      <Stepper activeStep={step} alternativeLabel sx={{ mb: 4 }}>
        {STEPS.map(label => (
          <Step key={label}>
            <StepLabel sx={{ '& .MuiStepLabel-label': { fontSize: 11 } }}>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {/* Step Content */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3, minHeight: 300 }}>
        {renderStep()}
      </Paper>

      {/* Navigation */}
      <Box display="flex" justifyContent="space-between">
        <Button startIcon={<ArrowBack />} disabled={step === 0} onClick={() => setStep(s => s - 1)} variant="outlined">Back</Button>
        {step < STEPS.length - 1 ? (
          <Button endIcon={<ArrowForward />} onClick={() => setStep(s => s + 1)} variant="contained"
            disabled={step === 0 && !customerName}>
            Continue
          </Button>
        ) : (
          <Button startIcon={<DownloadIcon />} onClick={handleDownload} variant="contained"
            disabled={!customerName || !finalPrice}
            sx={{ bgcolor: '#1a1a1a', '&:hover': { bgcolor: '#333' } }}>
            Download PDF
          </Button>
        )}
      </Box>
    </Box>
  );
};
