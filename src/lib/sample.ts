import { defaultTextStyle, emptyLayout, newSection } from "./layout";
import type { BulletinLayout } from "./types";

export const SAMPLE_CHURCH = {
  name: "Central Baptist Church of Columbus",
  address: "1955 Frank Rd, Columbus, OH 43223",
  website: "https://centralbaptistcolumbus.org/",
  phone: "(614) 279-3115",
};

export const SAMPLE_WELCOME =
  "Lift up your eyes, and look on the fields; for they are white already to harvest.";

export function sampleTemplateLayout(): BulletinLayout {
  const layout = emptyLayout();

  layout.outside.pages["1"] = {
    sections: [
      newSection({
        name: "Church name",
        locked: true,
        x: 0.35,
        y: 0.4,
        width: 4.8,
        height: 1.15,
        elements: [
          {
            id: "p1-church-name",
            type: "fixedHeading",
            text: SAMPLE_CHURCH.name,
            style: defaultTextStyle({ fontSize: 18, fontWeight: "bold", align: "center" }),
          },
        ],
      }),
      newSection({
        name: "Welcome",
        locked: true,
        x: 0.4,
        y: 1.7,
        width: 4.7,
        height: 1.7,
        elements: [
          {
            id: "p1-welcome",
            type: "fixedText",
            text: `${SAMPLE_WELCOME}\nJohn 4:35`,
            style: defaultTextStyle({ fontSize: 12, fontStyle: "italic", align: "center" }),
          },
        ],
      }),
      newSection({
        name: "Sermon title",
        locked: false,
        x: 0.4,
        y: 3.6,
        width: 4.7,
        height: 1.3,
        elements: [
          {
            id: "p1-sermon-label",
            type: "fixedHeading",
            text: "Sermon",
            style: defaultTextStyle({ fontSize: 11, fontWeight: "bold", align: "center", fontFamily: "sans" }),
          },
          {
            id: "p1-sermon-title",
            type: "variableHeading",
            text: "",
            fieldKey: "sermonTitle",
            style: defaultTextStyle({ fontSize: 16, fontWeight: "bold", align: "center" }),
          },
        ],
      }),
      newSection({
        name: "Service date",
        locked: false,
        x: 0.4,
        y: 7.3,
        width: 4.7,
        height: 0.7,
        elements: [
          {
            id: "p1-date",
            type: "variableText",
            text: "",
            fieldKey: "serviceDate",
            style: defaultTextStyle({ fontSize: 12, align: "center", fontFamily: "sans" }),
          },
        ],
      }),
    ],
  };

  layout.inside.pages["2"] = {
    sections: [
      newSection({
        name: "Order of worship",
        locked: false,
        x: 0.3,
        y: 0.35,
        width: 4.9,
        height: 5.3,
        elements: [
          {
            id: "p2-order-heading",
            type: "fixedHeading",
            text: "Order of Worship",
            style: defaultTextStyle({ fontSize: 14, fontWeight: "bold", align: "center" }),
          },
          {
            id: "p2-order-table",
            type: "table",
            headerRow: false,
            rows: [
              ["Welcome", ""],
              ["Hymn", ""],
              ["Prayer", ""],
              ["Message", ""],
              ["Invitation", ""],
            ],
            style: defaultTextStyle({ fontFamily: "sans", fontSize: 11 }),
          },
        ],
      }),
      newSection({
        name: "Staff names",
        locked: false,
        x: 0.3,
        y: 5.85,
        width: 4.9,
        height: 2.2,
        elements: [
          {
            id: "p2-staff-heading",
            type: "fixedHeading",
            text: "Church Staff",
            style: defaultTextStyle({ fontSize: 13, fontWeight: "bold", align: "center" }),
          },
          {
            id: "p2-staff-names",
            type: "variableText",
            text: "",
            fieldKey: "staffNames",
            style: defaultTextStyle({ fontSize: 11, align: "center", fontFamily: "sans" }),
          },
        ],
      }),
    ],
  };

  layout.inside.pages["3"] = {
    sections: [
      newSection({
        name: "Announcements",
        locked: false,
        x: 0.3,
        y: 0.35,
        width: 4.9,
        height: 4.6,
        elements: [
          {
            id: "p3-announcements-heading",
            type: "fixedHeading",
            text: "Announcements",
            style: defaultTextStyle({ fontSize: 14, fontWeight: "bold", align: "center" }),
          },
          {
            id: "p3-announcements",
            type: "variableText",
            text: "",
            fieldKey: "announcements",
            style: defaultTextStyle({ fontSize: 11, fontFamily: "sans" }),
          },
        ],
      }),
      newSection({
        name: "Service times",
        locked: true,
        x: 0.3,
        y: 5.15,
        width: 4.9,
        height: 2.9,
        elements: [
          {
            id: "p3-times-heading",
            type: "fixedHeading",
            text: "Service Times",
            style: defaultTextStyle({ fontSize: 13, fontWeight: "bold", align: "center" }),
          },
          {
            id: "p3-times",
            type: "fixedText",
            text: "Sunday School 10:00am\nSunday morning service 11:00am\nSunday afternoon 4:00pm\nWednesday 7:00pm",
            style: defaultTextStyle({ fontSize: 11, align: "center", fontFamily: "sans" }),
          },
        ],
      }),
    ],
  };

  layout.outside.pages["4"] = {
    sections: [
      newSection({
        name: "Church contact",
        locked: true,
        x: 0.35,
        y: 0.5,
        width: 4.8,
        height: 3.2,
        elements: [
          {
            id: "p4-church-name",
            type: "fixedHeading",
            text: SAMPLE_CHURCH.name,
            style: defaultTextStyle({ fontSize: 14, fontWeight: "bold", align: "center" }),
          },
          {
            id: "p4-contact",
            type: "fixedText",
            text: `${SAMPLE_CHURCH.address}\n${SAMPLE_CHURCH.phone}\n${SAMPLE_CHURCH.website}`,
            style: defaultTextStyle({ fontSize: 11, align: "center", fontFamily: "sans" }),
          },
        ],
      }),
      newSection({
        name: "Service times",
        locked: true,
        x: 0.35,
        y: 4.0,
        width: 4.8,
        height: 3.6,
        elements: [
          {
            id: "p4-times-heading",
            type: "fixedHeading",
            text: "Service Times",
            style: defaultTextStyle({ fontSize: 13, fontWeight: "bold", align: "center" }),
          },
          {
            id: "p4-times",
            type: "fixedText",
            text: "Sunday School 10:00am\nSunday morning service 11:00am\nSunday afternoon 4:00pm\nWednesday 7:00pm",
            style: defaultTextStyle({ fontSize: 11, align: "center", fontFamily: "sans" }),
          },
        ],
      }),
    ],
  };

  return layout;
}
