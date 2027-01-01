import { prisma } from "@/lib/prisma";
import { sendSMS } from "@/lib/sms";
import { DEFAULT_REPAIR_FLOW_CONFIG, type RepairFlowConfig } from "@/lib/repair-flow-config";

const STATUS_LABELS: Record<string, string> = {
  pending_confirm: "待确认",
  confirmed: "已确认",
  in_progress: "维修中",
  completed: "已完成",
  cancelled: "已取消",
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get("phone")?.trim();

    const reference=searchParams.get("reference")?.trim();
    if (!phone || !reference) {
      return Response.json({ error: "请提供手机号" }, { status: 400 });
    }

    const bookings = await prisma.repairBooking.findMany({
      where: { userPhone: phone,orderNumber:reference },
      orderBy: { createdAt: "desc" },
      include: {
        merchant: { select: { name: true, address: true, phone: true } },
        repairService: {
          include: {
            repairType: { select: { name: true } },
            deviceModel: {
              select: {
                name: true,
                brand: { select: { name: true } },
              },
            },
          },
        },
        review: { select: { id: true } },
      },
    });

    return Response.json(
      bookings.map((b) => ({
        orderNumber: b.orderNumber,
        status: b.status,
        statusLabel: b.workshopStage==="received"?(STATUS_LABELS[b.status] ?? b.status):b.workshopStage,
        merchantName: b.merchant?.name ?? null,
        merchantAddress: b.merchant?.address ?? null,
        merchantPhone: b.merchant?.phone ?? null,
        serviceMode: b.serviceMode,
        collectionAddress: b.collectionAddress,
        serviceName: b.repairService.repairType.name,
        deviceBrand: b.repairService.deviceModel.brand.name,
        deviceModel: b.repairService.deviceModel.name,
        appointmentTime: b.appointmentTime,
        quotedPrice: Number(b.quotedPrice),
        createdAt: b.createdAt,
        hasReview: !!b.review,
      }))
    );
  } catch (error) {
    console.error("[Public Bookings By Phone Error]", error);
    return Response.json({ error: "查询失败" }, { status: 500 });
  }
}

function generateOrderNumber(): string {
  return "IER-"+crypto.randomUUID();
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      merchantId?: number;
      repairServiceId: number;
      serviceMode?: string;
      collectionAddress?: string;
      faultDescription?: string;
      termsAccepted?: boolean;
      userName: string;
      userPhone: string;
      userEmail?: string;
      appointmentTime: string;
      notes?: string;
    };

    const { merchantId, repairServiceId, userName, userPhone, userEmail, appointmentTime, notes, serviceMode = "in_store", collectionAddress, faultDescription, termsAccepted } = body;

    if (!repairServiceId || !userName?.trim() || !userPhone?.trim() || !appointmentTime) {
      return Response.json({ error: "缺少必填字段" }, { status: 400 });
    }
    const configRow = await prisma.siteContent.findUnique({ where: { key: "repair.flow.config" }, select: { value: true } });
    const flowConfig = (configRow?.value as unknown as RepairFlowConfig | undefined) ?? DEFAULT_REPAIR_FLOW_CONFIG;
    if (flowConfig.faultDescription.required && !faultDescription?.trim()) return Response.json({ error: flowConfig.faultDescription.label }, { status: 400 });
    if (!["in_store", "nationwide_collection", "dublin_same_day"].includes(serviceMode)) return Response.json({ error: "Invalid repair option" }, { status: 400 });
    const selectedMode = flowConfig.modes.find((mode) => mode.id === serviceMode);
    if (!selectedMode?.enabled) return Response.json({ error: "This repair option is currently unavailable" }, { status: 400 });
    if (flowConfig.terms.required && termsAccepted !== true) return Response.json({ error: "Please accept the repair request terms" }, { status: 400 });
    if (serviceMode === "in_store" && !merchantId) return Response.json({ error: "Please choose a store" }, { status: 400 });
    if (serviceMode !== "in_store" && flowConfig.collectionAddress.required && !collectionAddress?.trim()) return Response.json({ error: flowConfig.collectionAddress.label }, { status: 400 });

    const repairService = await prisma.repairService.findFirst({ where: { id: repairServiceId, isActive: true }, include: { merchantServices: { where: { isActive: true, merchant: { isActive: true } }, orderBy: { price: "asc" }, take: 1, include: { merchant: { select: { id: true, name: true, address: true, phone: true } } } } } });
    if (!repairService || !repairService.merchantServices.length) return Response.json({ error: "This repair is currently unavailable" }, { status: 404 });
    const selectedOffer = serviceMode === "in_store" ? await prisma.merchantService.findFirst({ where: { merchantId, repairServiceId, isActive: true, merchant: { isActive: true } }, include: { merchant: { select: { id: true, name: true, address: true, phone: true } } } }) : repairService.merchantServices[0];
    if (!selectedOffer) return Response.json({ error: "This shop does not offer the selected repair" }, { status: 404 });

    const appointmentMs = Date.parse(appointmentTime);
    if (!Number.isFinite(appointmentMs)) return Response.json({ error: "Choose a valid appointment date." }, { status: 400 });
    if (serviceMode === "in_store" && appointmentMs <= Date.now()) return Response.json({ error: "Choose a future appointment." }, { status: 400 });
    if (serviceMode !== "in_store") {
      const requestedDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(appointmentMs));
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      if (requestedDay < today) return Response.json({ error: "Choose today or a future collection date." }, { status: 400 });
    }
    const orderNumber = generateOrderNumber();

    const booking = await prisma.repairBooking.create({
      data: {
        orderNumber,
        merchantId: serviceMode === "in_store" ? merchantId! : null,
        repairServiceId,
        serviceMode,
        collectionAddress: serviceMode === "in_store" ? null : collectionAddress?.trim() || null,
        termsAccepted: termsAccepted === true,
        userName: userName.trim(),
        userPhone: userPhone.trim(),
        userEmail: userEmail || null,
        appointmentTime: new Date(appointmentTime),
        quotedPrice: selectedOffer.price,
        notes: [faultDescription?.trim(), notes?.trim()].filter(Boolean).join("\n\n") || null,
        status: "pending_confirm",
      },
      include: {
        merchant: { select: { name: true, address: true, phone: true } },
        repairService: { include: { repairType: true, deviceModel: true } },
      },
    });

    const apptStr = new Date(booking.appointmentTime).toLocaleString("en-IE", {
      timeZone: "Europe/Dublin",
      dateStyle: "medium",
      timeStyle: "short",
    });

    // Notify merchant
    if (booking.merchant?.phone) {
      void sendSMS(
        booking.merchant.phone,
        `New booking [${booking.orderNumber}]: ${booking.repairService.deviceModel.name} ${booking.repairService.repairType.name} from ${userName}. Appt: ${apptStr}. Phone: ${userPhone}`
      );
    }

    // Confirm to consumer
    void sendSMS(
      userPhone,
      `Your repair request [${booking.orderNumber}] is received. Appt: ${apptStr}. We'll confirm the repair arrangements shortly.`
    );

    return Response.json(
      {
        orderNumber: booking.orderNumber,
        status: booking.status,
        merchantName: booking.merchant?.name ?? null,
        merchantAddress: booking.merchant?.address ?? null,
        merchantPhone: booking.merchant?.phone ?? null,
        serviceMode: booking.serviceMode,
        collectionAddress: booking.collectionAddress,
        serviceName: booking.repairService.repairType.name,
        deviceModel: booking.repairService.deviceModel.name,
        appointmentTime: booking.appointmentTime,
        quotedPrice: Number(booking.quotedPrice),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[Public Booking Create Error]", error);
    return Response.json({ error: "预约提交失败" }, { status: 500 });
  }
}
