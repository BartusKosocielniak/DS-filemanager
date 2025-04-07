//const
//dokoncz
const express = require("express")
const app = express()
const PORT = 3000;
const path = require("path")
const fs = require("fs")
const hbs = require('express-handlebars');
app.use(express.urlencoded({
    extended: true
}));
app.use(express.static('static'))

app.set('views', path.join(__dirname, 'views'));         // ustalamy katalog views
app.engine('hbs', hbs({ defaultLayout: 'main.hbs' }));   // domyślny layout, potem można go zmienić
app.set('view engine', 'hbs');                           // określenie nazwy silnika szablonów

app.get("/", function (req,res){
    res.redirect('/filemanager')
})
//do cz 2 mopzna dpdac po kolei do linku i na podstawie tego wyswietlac genialne 
app.get("/filemanager", function (req, res) {

    res.render('filemanager.hbs', context);
})

app.post('/addFolder', (req, res) => {
    const filepath = path.join(__dirname, "files", req.body.name)
    if (!fs.existsSync(filepath)) {
        fs.mkdir(filepath, (err) => {
            if (err) throw err
            console.log("jest");
        })
    }
    res.redirect('/filemanager')
})
//to zawsze na końcu
app.listen(PORT, function () {
    fs.readdir(path.join(__dirname, "files"), (err, files) => {
        if (err) throw err
        files.forEach((file) => {
            fs.lstat(path.join(__dirname, "files", file), (err, stats) => {
                if(stats.isDirectory()){
                    
                }
            })
        })
    })
    console.log("start serwera na porcie " + PORT)
})