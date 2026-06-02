const Setting = require('../models/Setting');

// Lấy thông tin cài đặt hệ thống (Public)
exports.getSettings = async (req, res) => {
    try {
        let settings = await Setting.findOne();
        if (!settings) {
            settings = await Setting.create({});
        }
        res.status(200).json({
            success: true,
            settings
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Cập nhật cài đặt hệ thống (Admin)
exports.updateSettings = async (req, res) => {
    try {
        const {
            logoText,
            logoSubtext,
            logoIcon,
            address,
            owner,
            email,
            hotline,
            workingHours,
            payments,
            fanpageName,
            fanpageLikes,
            fanpageLink,
            mapUrl
        } = req.body;

        let settings = await Setting.findOne();
        if (!settings) {
            settings = new Setting();
        }

        if (logoText !== undefined) settings.logoText = logoText;
        if (logoSubtext !== undefined) settings.logoSubtext = logoSubtext;
        if (logoIcon !== undefined) settings.logoIcon = logoIcon;
        if (address !== undefined) settings.address = address;
        if (owner !== undefined) settings.owner = owner;
        if (email !== undefined) settings.email = email;
        if (hotline !== undefined) settings.hotline = hotline;
        if (workingHours !== undefined) settings.workingHours = workingHours;
        if (payments !== undefined) {
            settings.payments = Array.isArray(payments) 
                ? payments 
                : payments.split(',').map(p => p.trim()).filter(Boolean);
        }
        if (fanpageName !== undefined) settings.fanpageName = fanpageName;
        if (fanpageLikes !== undefined) settings.fanpageLikes = fanpageLikes;
        if (fanpageLink !== undefined) settings.fanpageLink = fanpageLink;
        if (mapUrl !== undefined) settings.mapUrl = mapUrl;

        await settings.save();

        res.status(200).json({
            success: true,
            message: 'Cập nhật cài đặt hệ thống thành công!',
            settings
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
