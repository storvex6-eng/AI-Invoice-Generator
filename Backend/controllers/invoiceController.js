
const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");

const VALID_STATUSES = ["Paid", "UnPaid"];

// Reject malformed ids up front so Mongoose doesn't throw a CastError (500).
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Get logged-in user's ID
const getUserId = (req) => {
  return req.user?._id || req.user?.id || req.user;
};

// Calculate and normalize invoice items
const calculateInvoiceTotals = (items = []) => {
  let subtotal = 0;
  let taxTotal = 0;

  const normalizedItems = items.map((item) => {
    const quantity = Number(item.quantity) || 0;
    const unitPrice = Number(item.unitPrice ?? item.price) || 0;
    const taxPercent = Number(item.taxPercent) || 0;

    const itemSubtotal = quantity * unitPrice;
    const itemTax = (itemSubtotal * taxPercent) / 100;

    // Round each line total to two decimal places
    const itemTotal = Number(
      (itemSubtotal + itemTax).toFixed(2)
    );

    subtotal += itemSubtotal;
    taxTotal += itemTax;

    return {
      name: item.name || "",
      quantity,
      unitPrice,
      taxPercent,
      total: itemTotal,
    };
  });

  subtotal = Number(subtotal.toFixed(2));
  taxTotal = Number(taxTotal.toFixed(2));

  const total = Number((subtotal + taxTotal).toFixed(2));

  return {
    items: normalizedItems,
    subtotal,
    taxTotal,
    total,
  };
};

// @desc    Create new invoice
// @route   POST /api/invoices
// @access  Private
exports.createInvoice = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        message: "Not authorized. Please log in.",
      });
    }

    const {
      invoiceNumber,
      invoiceDate,
      dueDate,
      billFrom,
      billTo,
      items,
      notes,
      paymentTerms,
      status,
    } = req.body;

    if (!invoiceNumber || !Array.isArray(items)) {
      return res.status(400).json({
        message: "Invoice number and items are required.",
      });
    }

    if (items.some((item) => !String(item?.name ?? "").trim())) {
      return res.status(400).json({ message: "Every item needs a name." });
    }

    const calculations = calculateInvoiceTotals(items);

    const invoice = new Invoice({
      user: userId,
      invoiceNumber,
      invoiceDate: invoiceDate || undefined,
      dueDate: dueDate || null,
      billFrom,
      billTo,
      items: calculations.items,
      notes,
      paymentTerms,
      status: VALID_STATUSES.includes(status) ? status : "UnPaid",
      subtotal: calculations.subtotal,
      taxTotal: calculations.taxTotal,
      total: calculations.total,
    });

    await invoice.save();

    return res.status(201).json(invoice);
  } catch (error) {
    console.error("Create invoice error:", error);

    return res.status(500).json({
      message: "Error creating invoice",
      error: error.message,
    });
  }
};

// @desc    Get all invoices of logged-in user
// @route   GET /api/invoices
// @access  Private
exports.getInvoices = async (req, res) => {
  try {
    const userId = getUserId(req);

    const invoices = await Invoice.find({
      user: userId,
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json(invoices);
  } catch (error) {
    console.error("Fetch invoices error:", error);

    return res.status(500).json({
      message: "Error fetching invoices",
      error: error.message,
    });
  }
};

// @desc    Get single invoice by ID
// @route   GET /api/invoices/:id
// @access  Private
exports.getInvoiceById = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    const invoice = await Invoice.findOne({
      _id: req.params.id,
      user: userId,
    }).populate("user", "name email");

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    return res.status(200).json(invoice);
  } catch (error) {
    console.error("Fetch invoice error:", error);

    return res.status(500).json({
      message: "Error fetching invoice",
      error: error.message,
    });
  }
};

// @desc    Update invoice
// @route   PUT /api/invoices/:id
// @access  Private
exports.updateInvoice = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    // Find invoice belonging to the logged-in user
    const invoice = await Invoice.findOne({
      _id: req.params.id,
      user: userId,
    });

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    const {
      invoiceNumber,
      invoiceDate,
      dueDate,
      billFrom,
      billTo,
      items,
      notes,
      paymentTerms,
      status,
    } = req.body;

    // Update only fields supplied by the frontend
    if (invoiceNumber !== undefined) {
      invoice.invoiceNumber = invoiceNumber;
    }

    if (invoiceDate !== undefined) {
      invoice.invoiceDate = invoiceDate || null;
    }

    if (dueDate !== undefined) {
      invoice.dueDate = dueDate || null;
    }

    if (billFrom !== undefined) {
      invoice.billFrom = billFrom;
    }

    if (billTo !== undefined) {
      invoice.billTo = billTo;
    }

    if (notes !== undefined) {
      invoice.notes = notes;
    }

    if (paymentTerms !== undefined) {
      invoice.paymentTerms = paymentTerms;
    }

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          message: `Status must be one of: ${VALID_STATUSES.join(", ")}`,
        });
      }
      invoice.status = status;
    }

    // Recalculate totals when items are supplied
    if (Array.isArray(items)) {
      if (items.some((item) => !String(item?.name ?? "").trim())) {
        return res.status(400).json({ message: "Every item needs a name." });
      }

      const calculations = calculateInvoiceTotals(items);

      invoice.items = calculations.items;
      invoice.subtotal = calculations.subtotal;
      invoice.taxTotal = calculations.taxTotal;
      invoice.total = calculations.total;
    }

    await invoice.save();

    return res.status(200).json(invoice);
  } catch (error) {
    console.error("Update invoice error:", error);

    return res.status(500).json({
      message: "Error updating invoice",
      error: error.message,
    });
  }
};

// @desc    Delete invoice
// @route   DELETE /api/invoices/:id
// @access  Private
exports.deleteInvoice = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    // Only allow the owner to delete their invoice
    const invoice = await Invoice.findOneAndDelete({
      _id: req.params.id,
      user: userId,
    });

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    return res.status(200).json({
      message: "Invoice deleted successfully",
    });
  } catch (error) {
    console.error("Delete invoice error:", error);

    return res.status(500).json({
      message: "Error deleting invoice",
      error: error.message,
    });
  }
};
