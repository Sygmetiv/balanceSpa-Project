
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import logo from "../assets/logo1.png";
import bodyFrontImg from "../assets/body-forward.png";
import bodyBackImg from "../assets/body-backward.png";

const BODY_IMG_WIDTH = 145;
const BODY_IMG_HEIGHT = 205;

// Body part positions
const BODY_PARTS = {
  front: [
    { id: "head_front", x: 50, y: 12, label: "Head" },
    { id: "neck_front", x: 50, y: 20, label: "Neck" },
    { id: "left_shoulder", x: 35, y: 25, label: "Left Shoulder" },
    { id: "right_shoulder", x: 63, y: 25, label: "Right Shoulder" },
    { id: "chest", x: 50, y: 30, label: "Chest" },
    { id: "abdomen", x: 50, y: 45, label: "Abdomen" },
    { id: "left_arm_front", x: 30, y: 35, label: "Left Arm" },
    { id: "right_arm_front", x: 70, y: 35, label: "Right Arm" },
    { id: "left_wrist", x: 30, y: 50, label: "Left Wrist" },
    { id: "right_wrist", x: 70, y: 50, label: "Right Wrist" },
    { id: "left_leg_front", x: 40, y: 62, label: "Left Thigh" },
    { id: "right_leg_front", x: 60, y: 62, label: "Right Thigh" },
    { id: "left_foot", x: 40, y: 78, label: "Left Leg" },
    { id: "right_foot", x: 60, y: 78, label: "Right Leg" }
  ],
  back: [
    { id: "head_back", x: 50, y: 12, label: "Head" },
    { id: "neck_back", x: 50, y: 20, label: "Neck" },
    { id: "left_back_shoulders", x: 35, y: 25, label: "Left Back Shoulders" },
    { id: "right_back_shoulders", x: 63, y: 25, label: "Right Back Shoulders" },
    { id: "left_back_wrist", x: 30, y: 50, label: "Left Back Wrist" },
    { id: "right_back_wrist", x: 70, y: 50, label: "Right Back Wrist" },
    { id: "upper_back", x: 50, y: 30, label: "Upper Back" },
    { id: "lower_back", x: 50, y: 45, label: "Lower Back" },
    { id: "left_back_thigh", x: 40, y: 60, label: "Left Back Thigh" },
    { id: "Right_back_thigh", x: 60, y: 60, label: "Right Back Thigh" },
    { id: "left_arm_back", x: 30, y: 35, label: "Left Back Arm" },
    { id: "right_arm_back", x: 70, y: 35, label: "Right Back Arm" },
    { id: "left_leg_back", x: 40, y: 75, label: "Left Back Leg" },
    { id: "right_leg_back", x: 60, y: 75, label: "Right Back Leg" }
  ]
};

// Get selected body part labels
const getSelectedPartLabels = (selectedBodyParts = [], language = "en") => {
  const allParts = [...BODY_PARTS.front, ...BODY_PARTS.back];

  const bodyPartTranslations = {
    Head: "الرأس",
    Neck: "الرقبة",
    "Left Shoulder": "الكتف الأيسر",
    "Right Shoulder": "الكتف الأيمن",
    Chest: "الصدر",
    Abdomen: "البطن",
    "Left Arm": "الذراع اليسرى",
    "Right Arm": "الذراع اليمنى",
    "Left Wrist": "المعصم الأيسر",
    "Right Wrist": "المعصم الأيمن",
    "Left Thigh": "الفخذ الأيسر",
    "Right Thigh": "الفخذ الأيمن",
    "Left Leg": "الساق اليسرى",
    "Right Leg": "الساق اليمنى",
    "Left Back Shoulders": "أكتاف الظهر اليسرى",
    "Right Back Shoulders": "أكتاف الظهر اليمنى",
    "Left Back Wrist": "معصم الظهر الأيسر",
    "Right Back Wrist": "معصم الظهر الأيمن",
    "Upper Back": "أعلى الظهر",
    "Lower Back": "أسفل الظهر",
    "Left Back Thigh": "فخذ الظهر الأيسر",
    "Right Back Thigh": "فخذ الظهر الأيمن",
    "Left Back Arm": "ذراع الظهر اليسرى",
    "Right Back Arm": "ذراع الظهر اليمنى",
    "Left Back Leg": "ساق الظهر اليسرى",
    "Right Back Leg": "ساق الظهر اليمنى"
  };

  return selectedBodyParts.map((partId) => {
    const part = allParts.find((p) => p.id === partId);

    if (!part) return partId;

    return language === "ar"
      ? bodyPartTranslations[part.label] || part.label
      : part.label;
  });
};

// Render body diagrams
const renderBodySVG = (side, selectedIds = []) => {
  const parts = BODY_PARTS[side];

  return `
    <div style="
      position:relative;
      width:${BODY_IMG_WIDTH}px;
      height:${BODY_IMG_HEIGHT}px;
      display:inline-block;
      background:#222;
      border-radius:8px;
      border:2px solid #111;
    ">
      <img
        src="${side === "front" ? bodyFrontImg : bodyBackImg}"
        width="${BODY_IMG_WIDTH}"
        height="${BODY_IMG_HEIGHT}"
        style="
          display:block;
          object-fit:contain;
          filter:contrast(3) grayscale(1) brightness(1);
          background:#222;
        "
      />

      ${parts
        .map(({ id, x, y }) => {
          const isSelected = selectedIds.includes(id);

          return `
            <div style="
              position:absolute;
              left:${x}%;
              top:${y}%;
              width:16px;
              height:16px;
              border-radius:50%;
              background:${isSelected ? "#fff" : "rgba(120,120,120,0.15)"};
              border:2px solid #111;
              box-shadow:${isSelected ? "0 0 6px #fff" : "none"};
              transform:translate(-50%,-50%);
              display:flex;
              align-items:center;
              justify-content:center;
              font-size:10px;
              color:#222;
              font-weight:bold;
            ">
              ${
                isSelected
                  ? '<span style="display:block;width:12px;height:12px;background:#fff;border-radius:50%;border:2px solid #ef4444;"></span>'
                  : ""
              }
            </div>
          `;
        })
        .join("")}
    </div>
  `;
};

// Main PDF generator
export const generateAppointmentPDF = async (formData) => {
  const selectedFront =
    formData.selectedBodyParts?.filter((id) =>
      BODY_PARTS.front.some((p) => p.id === id)
    ) || [];

  const selectedBack =
    formData.selectedBodyParts?.filter((id) =>
      BODY_PARTS.back.some((p) => p.id === id)
    ) || [];

  const isAr = formData.language === "ar";

  // Create temporary PDF HTML container
  const container = document.createElement("div");

  container.style.position = "absolute";
  container.style.left = "-9999px";
  container.style.top = "0";
  container.style.width = "794px";
  container.style.minHeight = "auto";
  container.style.height = "auto";
  container.style.background = "#fff";
  container.style.fontFamily =
    "'Assistant', Arial, 'Tahoma', 'Microsoft Sans Serif', sans-serif";
  container.style.fontSize = "12px";
  container.style.color = "#222";
  container.style.direction = isAr ? "rtl" : "ltr";
  container.style.boxSizing = "border-box";

  document.body.appendChild(container);

  // Get names from selected IDs
  const getNames = (ids, list, type) => {
    if (!Array.isArray(ids)) return [];

    return ids.map((id) => {
      const obj = list.find(
        (item) => String(item.id) === String(id)
      );

      if (!obj) return id;

      if (type === "service" || type === "treatment") {
        if (isAr) return obj.name_ar || obj.name_en || id;

        return obj.name_en || obj.name_ar || id;
      }

      if (isAr) return obj.name_ar || obj.name || id;

      return obj.name || obj.name_ar || id;
    });
  };

  // Selected names
  const selectedServicesNames = getNames(
    formData.selectedServices,
    formData.categories || [],
    "service"
  );

  const selectedFoodsNames = getNames(
    formData.selectedFoods,
    formData.foodsList || [],
    "food"
  );

  const selectedProductsNames = getNames(
    formData.selectedProducts,
    formData.productsList || [],
    "product"
  );

  const selectedFacilitiesNames = getNames(
    formData.selectedFacilities,
    formData.facilitiesList || [],
    "facility"
  );

  // Treatment names with duration and price
  const selectedTreatmentsWithDuration = (
    formData.selectedTreatments || []
  ).map((treatmentId) => {
    const treatment = formData.treatments?.find(
      (t) => String(t.id) === String(treatmentId)
    );

    const durationInfo =
      formData.selectedDurations?.[treatmentId];

    if (treatment && durationInfo) {
      const treatmentName = isAr
        ? treatment.name_ar || treatment.name_en
        : treatment.name_en || treatment.name_ar;

      const currency = isAr ? "ريال" : "QAR";

      return `${treatmentName} (${durationInfo.duration} - ${durationInfo.price} ${currency})`;
    }

    if (treatment) {
      return isAr
        ? treatment.name_ar || treatment.name_en
        : treatment.name_en || treatment.name_ar;
    }

    return treatmentId;
  });

  // PDF labels
  const labels = {
    title: isAr ? "" : "Customer Consultation",
    personalDetails: isAr ? "البيانات الشخصية" : "Personal Details",
    name: isAr ? "الاسم" : "Name",
    phone: isAr ? "الهاتف" : "Phone",
    nationality: isAr ? "الجنسية" : "Nationality",

    selectedServices: isAr ? "الخدمات المختارة" : "Selected Services",
    selectedTreatments: isAr ? "العلاجات المختارة" : "Selected Treatments",
    selectedFoods: isAr
      ? "الأطعمة والمشروبات المختارة"
      : "Selected Foods & Beverages",
    selectedProducts: isAr ? "المنتجات المختارة" : "Selected Products",
    selectedFacilities: isAr ? "المرافق المختارة" : "Selected Facilities",

    knowAboutUs: isAr ? "كيف علمت عنا؟" : "How did you know about us?",
    source: isAr ? "المصدر" : "Source",
    socialMedia: isAr ? "وسائل التواصل الاجتماعي" : "Social Media",

    healthCondition: isAr
      ? "الحالة الصحية للعميل"
      : "Customer Health Condition",
    healthConditions: isAr ? "الحالات الصحية" : "Health Conditions",
    implants: isAr ? "الزراعات" : "Implants",
    implantDetails: isAr ? "تفاصيل الزراعات" : "Implant Details",

    massageOnly: isAr ? "للمساج فقط" : "For Massage Only",
    massagePressure: isAr ? "ضغط المساج" : "Massage Pressure",

    selectedBodyParts: isAr
      ? "أجزاء الجسم المختارة"
      : "Selected Body Parts",

    skinType: isAr ? "نوع البشرة" : "Skin Type",
    otherConcerns: isAr ? "مخاوف أخرى" : "Other Concerns",

    customerSignature: isAr ? "توقيع العميل" : "Customer Signature",

    bookingForSomeoneElse: isAr
      ? "الحجز لشخص آخر"
      : "Booking for someone else",

    guestName: isAr ? "اسم الضيف" : "Guest Name",
    guestPhone: isAr ? "هاتف الضيف" : "Guest Phone",

    guestSignature: isAr
      ? "توقيع الضيف (اختياري)"
      : "Guest Signature (Optional)",

    noDetailsProvided: isAr
      ? "لم يتم تقديم تفاصيل"
      : "No details provided",

    notAvailable: isAr ? "غير متوفر" : "N/A"
  };

  // Treatment policy
  const policy = isAr
    ? {
        title: "سياسة العلاج",
        intro:
          "لضمان تجربة آمنة ومريحة ومهنية لجميع ضيوفنا، يرجى التكرم بالالتزام بسياسات السبا التالية:",
        items: [
          [
            "الحدود المهنية:",
            "يقدم معالجونا علاجات صحية مهنية فقط. التدليك أو العلاجات الأخرى التي تشمل المناطق الخاصة أو الحساسة غير مسموح بها بتاتاً."
          ],
          [
            "إلغاء العلاج:",
            "إذا كنت ترغب في إلغاء العلاج أو التوقف عنه، يرجى إبلاغ المعالج أو فريق الاستقبال خلال أول 15 دقيقة من بدء الجلسة."
          ],
          [
            "عدم استرداد المبلغ بعد انتصاف الوقت:",
            "إذا تم إنجاز أكثر من 50% من وقت العلاج المحدد، نعتذر عن عدم إمكانية استرداد المبلغ المدفوع."
          ]
        ],
        outro:
          "نقدر تفهمكم وتعاونكم في مساعدتنا على الحفاظ على بيئة محترمة وآمنة ومريحة للجميع. شكراً لاختياركم منتجعنا الصحي، ونتطلع إلى تقديم تجربة ممتعة ومريحة لكم."
      }
    : {
        title: "Treatment Policy",
        intro:
          "To ensure a safe, comfortable, and professional experience for all our guests, we kindly ask you to observe the following spa policies:",
        items: [
          [
            "Professional Boundaries:",
            "Our therapists provide professional wellness treatments only. Massage or other treatments involving private or intimate areas are strictly not permitted."
          ],
          [
            "Treatment Cancellation:",
            "If you wish to cancel or discontinue your treatment, please inform our therapist or reception team within the first 15 minutes of the treatment."
          ],
          [
            "No Refund After Halfway Point:",
            "If more than 50% of the scheduled treatment time has already been completed, we regret that we are unable to provide a refund."
          ]
        ],
        outro:
          "We appreciate your understanding and cooperation in helping us maintain a respectful, safe, and relaxing environment for everyone. Thank you for choosing our spa. We look forward to providing you with a pleasant and relaxing wellness experience."
      };

  // Create PDF HTML
  container.innerHTML = `
    <style>
      * {
        box-sizing: border-box;
      }

      .pdf-header {
        text-align: center;
        padding: 10px 12px 4px;
        margin-bottom: 2px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }

      .pdf-logo {
        width: 80px;
        height: auto;
        max-height: 65px;
        object-fit: contain;
        margin-bottom: 4px;
        display: block;
      }

      .pdf-company {
        font-size: 22px;
        font-weight: bold;
        color: #1e293b;
        margin-bottom: 2px;
        letter-spacing: 2px;
      }

      .pdf-title {
        font-size: 16px;
        font-weight: 600;
        color: #2563eb;
        margin-bottom: 4px;
        letter-spacing: 1px;
      }

      .pdf-main {
        display: flex;
        gap: 8px;
        padding: 6px 10px 8px;
        background: #fff;
        align-items: flex-start;
        direction: ${isAr ? "rtl" : "ltr"};
      }

      .col {
        flex: 1;
        width: 50%;
        min-width: 0;
        background: #fff;
        border-radius: 8px;
        padding: 9px;
        margin-bottom: 0;
        box-shadow: 0 1px 4px rgba(0,0,0,0.05);
        overflow-wrap: anywhere;
        word-break: normal;
        font-size: 11px;
      }

      .section-title {
        font-size: 13px;
        font-weight: bold;
        margin-bottom: 6px;
        color: #222;
      }

      .label {
        font-weight: 600;
        margin-bottom: 2px;
        color: #444;
        font-size: 11px;
      }

      .value {
        margin-bottom: 5px;
        color: #222;
        font-size: 11px;
        line-height: 1.3;
      }

      .line {
        height: 1px;
        background: #eee;
        margin: 6px 0;
      }

      .body-images {
        display: flex;
        gap: 6px;
        justify-content: center;
        align-items: flex-start;
        margin-bottom: 4px;
      }

      .selected-parts-list {
        color: #222;
        padding: 3px 0 0;
        border-radius: 8px;
        margin-bottom: 4px;
        font-size: 10px;
      }

      .notes {
        margin-top: 0;
        color: #b91c1c;
        font-weight: bold;
        text-align: left;
      }

      .terms {
        margin-top: 0;
        color: #444;
        font-size: 10px;
        text-align: left;
        line-height: 1.35;
      }

      .selected-list {
        margin: 2px 0 6px;
      }

      .selected-list span {
        display: block;
        padding: 1px 0;
        margin: 0 0 2px;
        color: #222;
        font-size: 10px;
        font-weight: 500;
        line-height: 1.3;
      }

      .selected-parts-list .chip {
        display: inline-block;
        padding: 1px 0;
        margin: 0 4px 2px 0;
        color: #222;
        font-size: 10px;
        font-weight: 500;
        line-height: 1.3;
      }

      img {
        max-width: 100%;
      }
    </style>

    <div class="pdf-header">
      <img src="${logo}" class="pdf-logo" alt="BALANCE SPA Logo" />
      <div class="pdf-company">BALANCE SPA</div>
      <div class="pdf-title">${labels.title}</div>
    </div>

    <div class="pdf-main">

      <!-- LEFT COLUMN -->
      <div class="col">

        <div class="section-title">${labels.personalDetails}</div>

        <div class="label">${labels.name}</div>
        <div class="value">${formData.name || labels.notAvailable}</div>

        <div class="label">${labels.phone}</div>
        <div class="value">${formData.mobile || labels.notAvailable}</div>

        <div class="label">${labels.nationality}</div>
        <div class="value">${formData.nationality || labels.notAvailable}</div>

        ${
          formData.bookingForSomeoneElse
            ? `
              <div class="line"></div>
              <div class="section-title">${labels.bookingForSomeoneElse}</div>

              <div class="label">${labels.guestName}</div>
              <div class="value">${formData.otherPersonName || labels.notAvailable}</div>

              <div class="label">${labels.guestPhone}</div>
              <div class="value">${formData.otherPersonMobile || labels.notAvailable}</div>
            `
            : ""
        }

        <div class="label">${labels.selectedServices}</div>
        <div class="selected-list">
          ${
            selectedServicesNames.length
              ? selectedServicesNames.map((n) => `<span>&#8226; ${n}</span>`).join("")
              : labels.notAvailable
          }
        </div>

        <div class="label">${labels.selectedTreatments}</div>
        <div class="selected-list">
          ${
            selectedTreatmentsWithDuration.length
              ? selectedTreatmentsWithDuration.map((n) => `<span>&#8226; ${n}</span>`).join("")
              : labels.notAvailable
          }
        </div>

        <div class="label">${labels.selectedFoods}</div>
        <div class="selected-list">
          ${
            selectedFoodsNames.length
              ? selectedFoodsNames.map((n) => `<span>&#8226; ${n}</span>`).join("")
              : labels.notAvailable
          }
        </div>

        <div class="label">${labels.selectedProducts}</div>
        <div class="selected-list">
          ${
            selectedProductsNames.length
              ? selectedProductsNames.map((n) => `<span>&#8226; ${n}</span>`).join("")
              : labels.notAvailable
          }
        </div>

        <div class="label">${labels.selectedFacilities}</div>
        <div class="selected-list">
          ${
            selectedFacilitiesNames.length
              ? selectedFacilitiesNames.map((n) => `<span>&#8226; ${n}</span>`).join("")
              : labels.notAvailable
          }
        </div>

        <div class="line"></div>

        <div class="section-title">${labels.knowAboutUs}</div>

        <div class="label">${labels.source}</div>
        <div class="value">
          ${
            Array.isArray(formData.knowFrom) && formData.knowFrom.length
              ? formData.knowFrom.join(", ")
              : labels.notAvailable
          }
        </div>

        ${
          Array.isArray(formData.socialMedia) && formData.socialMedia.length
            ? `
              <div class="label">${labels.socialMedia}</div>
              <div class="value">${formData.socialMedia.join(", ")}</div>
            `
            : ""
        }

        <div class="line"></div>

        <div class="section-title">${labels.healthCondition}</div>

        <div class="label">${labels.healthConditions}</div>
        <div class="value">
          ${
            Array.isArray(formData.healthConditions)
              ? formData.healthConditions.join(", ")
              : labels.notAvailable
          }
        </div>

        <div class="label">${labels.implants}</div>
        <div class="value">${formData.implants || labels.notAvailable}</div>

        ${
          formData.implants &&
          String(formData.implants).toLowerCase() === "yes"
            ? `
              <div class="label">${labels.implantDetails}</div>
              <div class="value">${formData.implantDetails || labels.noDetailsProvided}</div>
            `
            : ""
        }

        <div class="line"></div>

        <div class="section-title">${labels.massageOnly}</div>

        <div class="label">${labels.massagePressure}</div>
        <div class="value">${formData.pressure || labels.notAvailable}</div>

      </div>

      <!-- RIGHT COLUMN -->
      <div class="col">

        <div class="section-title">${labels.selectedBodyParts}</div>

        <div class="body-images">
          ${renderBodySVG("front", selectedFront)}
          ${renderBodySVG("back", selectedBack)}
        </div>

        <div class="selected-parts-list">
          ${getSelectedPartLabels(
            formData.selectedBodyParts || [],
            formData.language
          )
            .map((label) => `<span class="chip">&#8226; ${label}</span>`)
            .join("")}
        </div>

        <div class="line"></div>

        <div class="section-title">${labels.skinType}</div>

        <div class="label">${labels.skinType}</div>
        <div class="value">${formData.skinType || labels.notAvailable}</div>

        <div class="label">${labels.otherConcerns}</div>
        <div class="value">${formData.otherConcerns || labels.notAvailable}</div>

        <div class="line"></div>

        <div class="section-title">${labels.customerSignature}</div>

        <div class="value">
          ${
            formData.signature
              ? `<img src="${formData.signature}" style="width:130px;height:48px;border-radius:6px;border:1px solid #ccc;object-fit:contain;" />`
              : isAr
                ? "لم يتم تقديم توقيع"
                : "No signature provided"
          }
        </div>

        ${
          formData.bookingForSomeoneElse
            ? `
              <div class="line"></div>
              <div class="section-title">${labels.guestSignature}</div>

              <div class="value">
                ${
                  formData.otherPersonSignature
                    ? `<img src="${formData.otherPersonSignature}" style="width:130px;height:48px;border-radius:6px;border:1px solid #ccc;object-fit:contain;" />`
                    : isAr
                      ? "لم يتم تقديم توقيع"
                      : "No signature provided"
                }
              </div>
            `
            : ""
        }

        <div class="line"></div>

        <div class="section-title">${policy.title}</div>

        <div style="
          font-size:10px;
          color:#444;
          line-height:1.35;
          margin-bottom:5px;
          text-align:${isAr ? "right" : "left"};
        ">
          ${policy.intro}
        </div>

        ${policy.items
          .map(
            ([h, t]) => `
              <div style="
                font-size:10px;
                color:#222;
                line-height:1.35;
                margin-bottom:4px;
                text-align:${isAr ? "right" : "left"};
              ">
                &#8226; <b>${h}</b> ${t}
              </div>
            `
          )
          .join("")}

        <div style="
          font-size:9px;
          color:#666;
          font-style:italic;
          line-height:1.35;
          margin-top:5px;
          text-align:${isAr ? "right" : "left"};
        ">
          ${policy.outro}
        </div>

        <div style="
          margin-top:10px;
          text-align:${isAr ? "right" : "left"};
        ">

          <div class="notes" style="
            color:#b91c1c;
            font-weight:bold;
            text-align:${isAr ? "right" : "left"};
            font-size:10px;
            margin-bottom:4px;
          ">
            ${
              isAr
                ? "ملاحظات: السلوك الجنسي محظور قانونًا ولن تتسامح معه الإدارة والسلطة."
                : "Notes: Sexual behavior is prohibited by law and will not be tolerated by the management and the Authority."
            }
          </div>

          <div class="terms" style="
            color:#444;
            font-size:10px;
            text-align:${isAr ? "right" : "left"};
            line-height:1.35;
          ">
            ${
              isAr
                ? "أقرّ أنا الموقّع أدناه بأنني قرأتُ وفهمتُ المحتويات والشروط الواردة أعلاه، وأقرّ بأن المعلومات التي قدّمتها صحيحة ودقيقة، وأدرك أهمية إبلاغ الموظفين بأي حالات طبية أو مخاوف صحية. يحتفظ المنتجع الصحي بالحق في رفض تقديم العلاج. وأوافق على أن المنتجع الصحي، وكذلك موظفيه وإدارته، غير مسؤولين عن تفاقم أي حالات صحية قائمة نتيجة للعلاج الذي أتلقاه. وأقرّ بأنني أخضع لهذا العلاج بمحض إرادتي."
                : "The undersigned has read and understood the above contents and terms. The undersigned represent that the information provided is true and accurate and understands the importance of alerting the staff to any medical conditions or concern. The spa reserves the right to refuse treatment. I agree that either the spa, not its employee or management shall be liable or responsible for aggravation of any existing conditions as a result of my treatment. I am voluntarily undertaking this treatment."
            }
          </div>

        </div>

      </div>
    </div>
  `;

  try {
    // Wait for images and fonts to load
    await Promise.all(
      Array.from(container.querySelectorAll("img")).map((img) => {
        if (img.complete) return Promise.resolve();

        return new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      })
    );

    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    // Render HTML into canvas
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      windowWidth: 794
    });

    // Create one-page A4 PDF
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true
    });

    const pageWidth = 210;
    const pageHeight = 297;

    // Reduced margins
    const margin = 3;

    const contentWidth = pageWidth - margin * 2;
    const contentHeight = pageHeight - margin * 2;

    // Fit the complete content inside one A4 page
    const scale = Math.min(
      contentWidth / canvas.width,
      contentHeight / canvas.height
    );

    const imageWidth = canvas.width * scale;
    const imageHeight = canvas.height * scale;

    // Center horizontally and vertically
    const x = (pageWidth - imageWidth) / 2;
    const y = (pageHeight - imageHeight) / 2;

    const pageImage = canvas.toDataURL("image/jpeg", 0.95);

    pdf.addImage(
      pageImage,
      "JPEG",
      x,
      y,
      imageWidth,
      imageHeight,
      undefined,
      "FAST"
    );

    // Return one-page PDF
    return pdf.output("blob");

  } finally {
    // Always remove temporary HTML
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  }
};
