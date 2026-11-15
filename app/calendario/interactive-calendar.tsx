"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import classicThemePlugin from "@fullcalendar/react/themes/classic";

type Event = {
  id: string;
  title: string;
  start: string;
  href?: string;
  color: string;
  textColor: string;
};

export function InteractiveCalendar({
  year,
  month,
  events,
}: {
  year: number;
  month: number;
  events: Event[];
}) {
  return (
    <div className="xv-fullcalendar">
      <FullCalendar
        plugins={[dayGridPlugin, classicThemePlugin]}
        initialView="dayGridMonth"
        initialDate={`${year}-${String(month).padStart(2, "0")}-01`}
        locale="pt-br"
        timeZone="America/Sao_Paulo"
        firstDay={0}
        headerToolbar={false}
        height="auto"
        events={events.map((event) => ({
          ...event,
          url: event.href,
          backgroundColor: event.color,
          borderColor: event.color,
        }))}
        eventClick={(info) => {
          const url = info.event.url;
          if (url?.startsWith("http")) {
            info.jsEvent.preventDefault();
            window.open(url, "_blank", "noopener,noreferrer");
          }
        }}
      />
    </div>
  );
}
