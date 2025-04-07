//const
//dokoncz
const express = require("express")
const app = express()
const PORT = 3000;
const path = require("path")
const hbs = require('express-handlebars');
app.use(express.urlencoded({
    extended: true
}));
app.use(express.static('static'))

app.set('views', path.join(__dirname, 'views'));         // ustalamy katalog views
app.engine('hbs', hbs({ defaultLayout: 'main.hbs' }));   // domyślny layout, potem można go zmienić
app.set('view engine', 'hbs');                           // określenie nazwy silnika szablonów

app.get("/filemanager", function (req, res) {
    res.render('filemanager.hbs');
})




//to zawsze na końcu
app.listen(PORT, function () {
    console.log("start serwera na porcie " + PORT)
})