//const
//dokoncz
const express = require('express')
const app = express()
const PORT = 3000
const path = require('path')
const fs = require('fs')
const hbs = require('express-handlebars')
const formidable = require('formidable')
const SVG_IMAGE = ['css', 'html', 'jpg', 'png', 'text']
let current_path = ''
const archiver = require('archiver');
app.use(
	express.urlencoded({
		extended: true,
	})
)
app.use(express.static('static'))

app.set('views', path.join(__dirname, 'views')) // ustalamy katalog views
app.engine(
	'hbs',
	hbs({
		defaultLayout: 'main.hbs',
		helpers: {
			getFileExtension: function (filename) {
				if (SVG_IMAGE.includes(filename.split('.').pop())) return filename.split('.').pop()
				else return 'new-file'
			},
		},
	})
)
app.set('view engine', 'hbs') // określenie nazwy silnika szablonów
app.get('/', function (req, res) {
	res.redirect('/filemanager')
})
//do cz 2 mopzna dpdac po kolei do linku i na podstawie tego wyswietlac genialne

app.get('/filemanager', function (req, res) {
	let dirPath = ''
	let currentPath = ''
	console.log('kurwa' + req.query.name)
	if (req.query.name != undefined) {
		current_path = req.query.name
		dirPath = path.join(__dirname, 'files', req.query.name)
		currentPath = req.query.name
	} else {
		dirPath = path.join(__dirname, 'files')
		currentPath = ''
	}

	fs.readdir(dirPath, (err, files) => {
		if (err) {
			console.error(err)
			return res.render('error.hbs')
		}

		const isDirectory = []
		const noDirectory = []

		if (files.length === 0) {
			const parts = currentPath.split('/')
			const paths = []
			let currentPathPart = ''

			for (let i = 1; i < parts.length; i++) {
				currentPathPart += (i === 0 ? '' : '/') + parts[i] // dodajemy slash przed każdą częścią poza pierwszą
				paths.push({ name: parts[i], path: currentPathPart })
			}
			return res.render('filemanager.hbs', {
				folders: isDirectory,
				files: noDirectory,
				root: currentPath.replace(/\/{2,}/g, '/'),
				paths: paths,
			})
		}

		let completed = 0

		files.forEach(file => {
			fs.lstat(path.join(dirPath, file), (err, stats) => {
				if (err) {
					console.error(err)
					return res.status(500).send('Błąd serwera')
				}

				if (stats.isDirectory()) {
					isDirectory.push(file)
				} else {
					noDirectory.push(file)
				}
				completed++
				if (completed == files.length) {
					const parts = currentPath.split('/')
					const paths = []
					let currentPathPart = ''

					for (let i = 1; i < parts.length; i++) {
						currentPathPart += (i === 0 ? '' : '/') + parts[i] // dodajemy slash przed każdą częścią poza pierwszą
						paths.push({ name: parts[i], path: currentPathPart })
					}
					const context = {
						folders: isDirectory,
						files: noDirectory,
						root: currentPath.replace(/\/{2,}/g, '/'),
						paths: paths,
					}
					// console.log(context)
					res.render('filemanager.hbs', context)
				}
			})
		})
	})
})

app.post('/addFolder', (req, res) => {
	const basePath = path.join(__dirname, 'files')
	const baseName = req.body.name
	let folderName = baseName
	// console.log("dupa cyce" + req.body.root);
	let folderPath = path.join(basePath, req.body.root, folderName)
	let counter = 1

	while (fs.existsSync(folderPath)) {
		folderName = `${baseName}(${counter})`
		folderPath = path.join(basePath, req.body.root, folderName)
		counter++
	}

	fs.mkdir(folderPath, err => {
		if (err) throw err
	})

	res.redirect(`/filemanager?name=${req.body.root}`)
})
app.get('/deleteFolder', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)
	console.log(filepath)
	if (fs.existsSync(filepath)) {
		fs.rm(filepath, { recursive: true }, err => {
			// <--- recursive żeby folder z plikami też się usunął
			if (err) throw err
			// console.log('Folder usunięty')
		})
	}
	const redirectPath = path.dirname(req.query.name)
	res.redirect(`/filemanager?name=${redirectPath}`)
})
app.get('/deleteFile', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)
	// console.log(filepath)
	if (fs.existsSync(filepath)) {
		fs.unlink(filepath, err => {
			if (err) throw err
			// console.log('Plik usunięty')
		})
	}
	const redirectPath = path.dirname(req.query.name)
	res.redirect(`/filemanager?name=${redirectPath}`)
})

app.get('/downloadFile', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name);

	if (fs.existsSync(filepath)) {
		// Rozpocznij pobieranie pliku
		res.download(filepath, (err) => {
			if (err) {
				console.error('Błąd podczas pobierania pliku:', err);
				return res.status(500).send('Błąd podczas pobierania pliku.'); // Zwróć błąd, jeśli wystąpił problem
			}
			// Po zakończeniu pobierania pliku, wykonaj przekierowanie
			// const redirectPath = path.dirname(req.query.name);
			// res.redirect(`/filemanager?name=${redirectPath}`);	
		});
	} else {
		// Jeśli plik nie istnieje, zwróć błąd 404
		res.status(404).send('Plik nie istnieje.');
	}
});
app.get('/zipFolder', (req, res) => { 
	const folderPath = path.join(__dirname, 'files', req.query.name);

	// Sprawdzenie, czy folder istnieje
	if (fs.existsSync(folderPath) && fs.lstatSync(folderPath).isDirectory()) {
		// Ustawienie odpowiednich nagłówków HTTP do wysyłania pliku ZIP
		res.setHeader('Content-Type', 'application/zip');
		res.setHeader('Content-Disposition', `attachment; filename="${req.query.name}.zip"`);

		// Tworzenie strumienia wyjściowego
		const archive = archiver('zip', {
			zlib: { level: 9 } // Ustawienie maksymalnego poziomu kompresji
		});

		// Po zakończeniu generowania ZIP zamknięcie odpowiedzi HTTP
		archive.on('end', function () {
			console.log('Zakończono generowanie ZIP');
		});

		// Obsługa błędów archiwizacji
		archive.on('error', function (err) {
			console.error('Błąd podczas archiwizacji:', err);
			return res.status(500).send('Błąd podczas tworzenia archiwum ZIP.');
		});

		// Połącz strumień odpowiedzi z archiwum
		archive.pipe(res);

		// Dodaj folder do archiwum
		archive.directory(folderPath, false);

		// Rozpocznij archiwizację
		archive.finalize();
	} else {
		// Jeśli folder nie istnieje, zwróć błąd 404
		res.status(404).send('Folder nie istnieje.');
	}
});


app.post('/uploadFiles', (req, res) => {
	const uploadDir = path.join(__dirname, 'files', current_path)

	let form = new formidable.IncomingForm()
	form.uploadDir = uploadDir
	form.keepExtensions = true
	form.multiples = true

	form.on('fileBegin', (field, file) => {
		let originalName = file.name
		let filePath = path.join(uploadDir, originalName)

		if (fs.existsSync(filePath)) {
			const ext = path.extname(originalName) // np. .jpg
			const nameWithoutExt = path.basename(originalName, ext) // nazwa
			let counter = 1

			while (fs.existsSync(path.join(uploadDir, `${nameWithoutExt}(${counter})${ext}`))) {
				counter++
			}

			file.path = path.join(uploadDir, `${nameWithoutExt}(${counter})${ext}`)
		} else {
			file.path = filePath
		}
	})

	form.parse(req, function (err, fields, files) {
		if (err) {
			console.error('Błąd podczas uploadu:', err)
			return res.status(500).json({ error: 'Błąd podczas uploadu pliku.' })
		}
		// console.log('Przesłane pola:', fields)
		// console.log('Przesłane pliki:', files)
		res.redirect(`/filemanager?name=${current_path}`)
	})
})

app.post('/addFile', (req, res) => {
	const basePath = path.join(__dirname, 'files')
	const baseName = req.body.name

	const ext = path.extname(baseName)
	const nameWithoutExt = path.basename(baseName, ext)

	let fileName = baseName
	let filePath = path.join(basePath, req.body.root, fileName)
	let counter = 1

	while (fs.existsSync(filePath)) {
		fileName = `${nameWithoutExt}(${counter})${ext}`
		filePath = path.join(basePath, req.body.root, fileName)
		counter++
	}

	fs.writeFile(filePath, 'nic :)', err => {
		if (err) throw err
		// console.log('Plik zapisany:', fileName)
	})

	res.redirect(`/filemanager?name=${req.body.root}`)
})

app.post('/renameFolder', (req, res) => {
	const basePath = path.join(__dirname, 'files')
	const root = req.body.root // Ścieżka obecnego folderu (względem "files")
	const newFolderName = req.body.name // Nowa nazwa folderu

	const oldPath = path.join(basePath, root)
	const parentPath = path.dirname(root)
	const newPath = path.join(basePath, parentPath, newFolderName) // po prostu do parenta dołącz nową nazwę

	if (!fs.existsSync(newPath)) {
		fs.rename(oldPath, newPath, err => {
			if (err) {
				console.error(err)
				return res.status(500).send('Błąd podczas zmiany nazwy folderu')
			}
				const redirect = `/filemanager?name=${parentPath.replace(/\/{2,}/g, '/')}/${newFolderName}`
				console.log(redirect);
				console.log(redirect.replace(/\/{2,}/g, '/'));
				res.redirect(redirect.replace(/\/{2,}/g, '/'))
		})
	} else {
		res.status(400).send('Folder o podanej nazwie już istnieje')
	}
})




app.get("*", function (req, res) {
        res.render('error.hbs')
    })

// //to zawsze na końcu
// app.listen(PORT, function () {
// 	console.log('start serwera na porcie ' + PORT)
// })
// const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
	console.log(`Serwer działa na porcie ${PORT}`)
})
