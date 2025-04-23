package main

import (
    //"bufio"
    "fmt"
    //"io"
    "os"
	"strings"
   // "maps" 
)

func check(e error) {
    if e != nil {
        panic(e)
    }
}

func main() {

    dat, err := os.ReadFile("fein.txt")
    check(err)

    f, err := os.Open("fein.txt")
    check(err)

    // b1 := make([]byte, 5)
    // n1, err := f.Read(b1)
    // check(err)
    // fmt.Printf("%d bytes: %s\n", n1, string(b1[:n1]))

    // o2, err := f.Seek(6, io.SeekStart)
    // check(err)
    // b2 := make([]byte, 2)
    // n2, err := f.Read(b2)
    // check(err)
    // fmt.Printf("%d bytes @ %d: ", n2, o2)
    // fmt.Printf("%v\n", string(b2[:n2]))

    // _, err = f.Seek(4, io.SeekCurrent)
    // check(err)

    // _, err = f.Seek(-10, io.SeekEnd)
    // check(err)

    // o3, err := f.Seek(6, io.SeekStart)
    // check(err)
    // b3 := make([]byte, 2)
    // n3, err := io.ReadAtLeast(f, b3, 2)
    // check(err)
    // fmt.Printf("%d bytes @ %d: %s\n", n3, o3, string(b3))

    // _, err = f.Seek(0, io.SeekStart)
    // check(err)

    // r4 := bufio.NewReader(f)
    // b4, err := r4.Peek(5)
    // check(err)
    // fmt.Printf("5 bytes: %s\n", string(b4))

    //fmt.Print(string(dat))
	
	arrWords := strings.Fields(string(dat))
	//fmt.Print(arrWords)
	
	//i := 0
    words := make(map[string]int)
	for i := 0; i < len(arrWords); i++ {
        arrWords[i] = strings.ToLower(arrWords[i])

        if(strings.HasSuffix(arrWords[i],",") || strings.HasSuffix(arrWords[i],".")){
            s := arrWords[i]
            arrWords[i]=s[:len(s)-1]
        }
        //fmt.Println(arrWords[i])
        if _, exists := words[arrWords[i]]; exists{
            words[arrWords[i]]++
        }else{
            words[arrWords[i]]=1
        }

        
	}
    for key, value := range words {
        fmt.Printf("Słowo: %s, Ilość: %d\n", key, value)
    }
    f.Close()

} 
