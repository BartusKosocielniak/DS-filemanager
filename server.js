//const
//dokoncz
const express = require('express')
const app = express()
const PORT = 3000
const path = require('path')
const fs = require('fs')
const hbs = require('express-handlebars')
const formidable = require('formidable')
app.use(
	express.urlencoded({
		extended: true,
	})
)
app.use(express.static('static'))

app.set('views', path.join(__dirname, 'views')) // ustalamy katalog views
app.engine('hbs', hbs({ defaultLayout: 'main.hbs' })) // domyślny layout, potem można go zmienić
app.set('view engine', 'hbs') // określenie nazwy silnika szablonów
app.get('/', function (req, res) {
	res.redirect('/filemanager')
})
//do cz 2 mopzna dpdac po kolei do linku i na podstawie tego wyswietlac genialne

app.get('/filemanager', function (req, res) {
	const dirPath = path.join(__dirname, 'files')

	fs.readdir(dirPath, async (err, files) => {
		if (err) throw err

		const isDirectory = []
		const noDirectory = []

		const statPromises = files.map(file => {
			return new Promise((resolve, reject) => {
				fs.lstat(path.join(dirPath, file), (err, stats) => {
					if (err) return reject(err)
					if (stats.isDirectory()) {
						isDirectory.push(file)
					} else {
						noDirectory.push(file)
					}
					resolve()
				})
			})
		})

		try {
			await Promise.all(statPromises)

			const context = {
				folders: isDirectory,
				files: noDirectory,
			}

			console.log(context) // ✅ Teraz to pokazuje poprawne dane
			res.render('filemanager.hbs', context)
		} catch (error) {
			console.error(error)
			res.status(500).send('Błąd serwera')
		}
	})
})

app.post('/addFolder', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.body.name)
	if (!fs.existsSync(filepath)) {
		console.log('jest')
		fs.mkdir(filepath, err => {
			if (err) throw err
		})
	}
	res.redirect('/filemanager')
})
app.get('/deleteFolder', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)
	console.log(filepath)
	if (fs.existsSync(filepath)) {
		fs.rmdir(filepath, err => {
			if (err) throw err
			console.log('nie ma ')
		})
	}
	res.redirect('/filemanager')
})
app.get('/deleteFile', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)
	console.log(filepath)
	fs.unlink(filepath, err => {
		if (err) throw err
		console.log('czas 1: ' + new Date().getMilliseconds())
	})
	res.redirect('/filemanager')
})
app.post('/uploadFiles', (req, res) => {
	//nalezy wykonac rowniez obsluge tego jak doaadamy o tej samej nazwie oraz to ze byla rzeczywiosta nazwa pliku

	let form = new formidable.IncomingForm();
    form.uploadDir = path.join(__dirname, 'files');
    form.keepExtensions = true; 
    form.multiples = true;     

    form.on('fileBegin', (field, file) => {
        file.path = path.join(__dirname, 'files', file.name);
    });


    form.parse(req, function (err, fields, files) {
        if (err) {
            console.error("Błąd podczas uploadu:", err);
            return res.status(500).json({ error: "Błąd podczas uploadu pliku." });
        }
        console.log("Przesłane pola:", fields);
        console.log("Przesłane pliki:", files);
        res.redirect("/filemanager");
    });
})
app.post('/addFile', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.body.name)

	fs.writeFile(filepath, 'nic :)', err => {
		if (err) throw err
		console.log('plik nadpisany')
	})
	res.redirect('/filemanager')
})

//to zawsze na końcu
app.listen(PORT, function () {
	console.log('start serwera na porcie ' + PORT)
})
