const express = require("express");
const router = express.Router();

router.get("*", (req, res) => {
    res.redirect("/site/calendario.html");
});

module.exports = router;
